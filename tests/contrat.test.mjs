// Signature et paiement : envoi simulé, adresses en .test, Stripe remplacé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../functions/_lib/sign.js';
import { onRequestPost as checkout } from '../functions/api/checkout.js';
import { openDB } from '../scripts/d1-local.mjs';
import { onRequestGet as creneaux } from '../functions/api/agenda.js';
import { onRequestPost as reservation } from '../functions/api/reservation.js';
import { agendaSimule } from '../scripts/agenda-simule.mjs';
import { createHmac } from 'node:crypto';
import { onRequestPost as webhook } from '../functions/api/stripe-webhook.js';

const data = { name: 'Léa Test', role: 'Gérante', company: 'Café Fictif', legalForm: 'SAS', siret: '12345678900011', address: '1 rue Fictive, 75000 Paris', email: 'lea@exemple.test', phone: '0600000000' };
const image = 'data:image/png;base64,iVBORw0KGgo=';

// Premier lundi, mardi ou jeudi au moins 7 jours plus tard.
const firstSlot = (() => {
  const d = new Date(); d.setUTCDate(d.getUTCDate() + 7);
  while (![1, 2, 4].includes(d.getUTCDay())) d.setUTCDate(d.getUTCDate() + 1);
  return { day: d.toISOString().slice(0, 10), start: '09:00' };
})();
const at = (time) => Date.parse(`${firstSlot.day}T${time}:00Z`);

function setup(extra = {}) {
  const mails = [], DB = openDB(), cal = agendaSimule();
  const env = { DB, agenda: cal.call, AGENDA_SECRET: cal.secret, STRIPE_SECRET_KEY: 'sk_test_faux', CONTRACT_COPY_TO: 'tito@exemple.test', sendMail: (m) => mails.push(m), ...extra };
  const post = async (path, body, headers = {}) => {
    const request = new Request('https://www.lemensprod.com/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.7', ...headers }, body: JSON.stringify(body) });
    const r = path === 'checkout' ? await checkout({ request, env }) : path === 'reservation' ? await reservation({ request, env }) : await handle(request, env);
    return { status: r.status, data: await r.json() };
  };
  const getCode = async (email = data.email) => {
    assert.equal((await post('contrat/code', { email })).status, 200);
    return mails.at(-1).subject.match(/\d{6}/)[0];
  };
  const signBody = (code, more = {}) => ({ planId: 'visibilite', qty: { short: 2 }, data, slot: firstSlot, agreed: true, image, code, ...more });
  const slots = async (plan = 'visibilite') => {
    const r = await creneaux({ request: new Request('https://www.lemensprod.com/api/agenda?plan=' + plan), env });
    return { status: r.status, data: await r.json() };
  };
  return { env, mails, post, getCode, signBody, cal, slots };
}

test('signature : contrat reconstruit, enregistré, envoyé au client et à Tito ; paiement ensuite seulement', async (t) => {
  const { env, mails, post, getCode, signBody } = setup();
  let sent;
  t.mock.method(globalThis, 'fetch', async (url, o) => { sent = o.body; return new Response(JSON.stringify({ url: 'https://stripe.test/s' })) });
  const pay = (planId = 'visibilite') => post('checkout', { planId, email: ' Lea@exemple.test', qty: { short: 0 }, amount: 1 });
  assert.equal((await pay()).status, 403);

  const code = await getCode();
  const r = await post('contrat/signer', signBody(code, { contractText: 'faux texte' }));
  assert.equal(r.status, 200);
  assert.deepEqual([r.data.ip, r.data.mailed], ['198.51.100.7', true]);
  const row = await env.DB.prepare('SELECT * FROM contracts').first();
  assert.equal(row.monthly, 770);
  assert.match(row.text, /770 € par mois/);
  assert.match(row.text, /Signé électroniquement le/);
  assert.equal(row.signature, image);
  assert.deepEqual(mails.slice(1).map((m) => m.to), ['lea@exemple.test', 'tito@exemple.test']);
  assert.equal((await post('contrat/signer', signBody(code))).status, 401, 'code à usage unique');

  assert.equal((await pay('expertise')).status, 403, 'autre pack');
  assert.equal((await pay()).status, 200);
  assert.equal(sent.get('line_items[0][price_data][unit_amount]'), '77000', 'prix du contrat, pas du navigateur');
});

test('code : essais limités, expiration, délai entre envois, limite par heure', async () => {
  const { env, post, getCode, signBody } = setup();
  const code = await getCode();
  assert.equal((await post('contrat/code', { email: data.email })).status, 429, 'attente 60 s');
  const wrong = code === '000000' ? '000001' : '000000';
  for (let i = 0; i < 5; i++) assert.equal((await post('contrat/signer', signBody(wrong))).status, 401);
  assert.equal((await post('contrat/signer', signBody(code))).status, 401, '6e essai refusé même avec le bon code');

  env.DB.exec('DELETE FROM sign_codes');
  const fresh = await getCode();
  env.DB.exec('UPDATE sign_codes SET expires = 0');
  assert.equal((await post('contrat/signer', signBody(fresh))).status, 401, 'expiré');

  for (let i = 0; i < 3; i++) { env.DB.exec('DELETE FROM sign_codes'); await getCode() }
  env.DB.exec('DELETE FROM sign_codes');
  assert.equal((await post('contrat/code', { email: data.email })).status, 429, '6e envoi dans l’heure');
});

test('refus : saisie invalide, autre origine, envoi raté, base absente', async () => {
  const { post, signBody } = setup();
  for (const bad of [{ data: { ...data, siret: '1' } }, { planId: 'gratuit' }, { agreed: false }, { image: 'data:text/html;base64,AA==' }])
    assert.equal((await post('contrat/signer', signBody('123456', bad))).status, 400);
  assert.equal((await post('contrat/code', { email: data.email }, { origin: 'https://ailleurs.test' })).status, 403);
  const down = setup({ sendMail: () => { throw new Error('refusé') } });
  assert.equal((await down.post('contrat/code', { email: data.email })).status, 502);
  assert.equal((await setup({ DB: undefined }).post('checkout', { planId: 'visibilite', email: data.email })).status, 503);
});

test('agenda : lundi, mardi, jeudi, 9 h à 18 h, 7 jours de délai, créneaux pris exclus, sans détail', async () => {
  const { cal, slots, env } = setup();
  cal.add('Rendez-vous privé', at('10:00'), at('12:00'));
  cal.add('Invitation refusée', at('14:00'), at('18:00'), { declined: true });
  const { data } = await slots();
  const min = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  for (const s of data.creneaux) {
    assert.ok([1, 2, 4].includes(new Date(s.day + 'T12:00Z').getUTCDay()), s.day);
    assert.ok(s.day >= min && s.start >= '09:00' && s.start <= '16:00', s.day + s.start);
  }
  assert.deepEqual(data.creneaux.filter((s) => s.day === firstSlot.day).map((s) => s.start), ['12:00', '13:00', '14:00', '15:00', '16:00']);
  assert.doesNotMatch(JSON.stringify(data), /privé/);
  env.AGENDA_SECRET = 'faux';
  assert.equal((await slots()).status, 503);
});

test('tournage : contrat daté, créneau revérifié, événement seulement après paiement Stripe confirmé', async (t) => {
  const { env, cal, mails, post, getCode, signBody } = setup();
  let session = { status: 'open', payment_status: 'unpaid' }, contract;
  t.mock.method(globalThis, 'fetch', async (url, o) => {
    if (o.method === 'POST') { contract = o.body.get('metadata[contract]'); return new Response('{"url":"https://stripe.test/s"}') }
    return new Response(JSON.stringify({ ...session, metadata: { contract } }));
  });
  const code = await getCode();
  assert.equal((await post('contrat/signer', signBody(code, { slot: { day: firstSlot.day, start: '08:00' } }))).status, 409);
  assert.equal((await post('contrat/signer', signBody(code))).status, 200, 'le code reste valable après un créneau refusé');
  assert.match((await env.DB.prepare('SELECT text FROM contracts').first()).text, /premier tournage est fixé le .*de 9 h à 11 h/);

  const pay = () => post('checkout', { planId: 'visibilite', email: data.email });
  const busy = cal.add('Entre-temps', at('09:00'), at('10:00'));
  assert.equal((await pay()).status, 409);
  cal.events.splice(cal.events.indexOf(busy), 1);
  assert.equal((await pay()).status, 200);

  const confirm = () => post('reservation', { session_id: 'cs_test_123456' });
  assert.equal((await confirm()).status, 402);
  assert.equal(cal.events.length, 0, 'rien avant paiement');
  session = { status: 'complete', payment_status: 'paid' };
  assert.equal((await confirm()).data.reserve, true);
  assert.equal((await confirm()).data.reserve, true);
  assert.deepEqual(cal.events.map((e) => e.title), ["Tournage Lemen's Prod · Café Fictif (Visibilité)"]);
  assert.equal((await env.DB.prepare('SELECT status FROM tournages').first()).status, 'reserve');

  // Créneau pris après l'ouverture du paiement : rien n'est créé, Tito est prévenu une seule fois.
  env.DB.exec("UPDATE tournages SET status = ''");
  cal.events.length = 0;
  cal.add('Autre', at('09:00'), at('11:00'));
  const sent = mails.length;
  assert.equal((await confirm()).data.reserve, false);
  await confirm();
  assert.equal(cal.events.length, 1);
  assert.deepEqual(mails.slice(sent).map((m) => m.to), ['tito@exemple.test']);
});

test('plafond de 5 tournages par mois : le mois complet disparaît, même pour payer', async () => {
  const { cal, slots, post, getCode, signBody } = setup();
  const month = firstSlot.day.slice(0, 7), inMonth = async () => (await slots()).data.creneaux.filter((s) => s.day.startsWith(month));
  const titles = ["Tournage Lemen's Prod · A", 'tournage lemen’s prod B', "TOURNAGE LEMEN'S PROD", "Tournage Lemen's Prod · D"];
  const add = (title, i) => cal.add(title, Date.parse(`${month}-0${i + 1}T19:00:00Z`), Date.parse(`${month}-0${i + 1}T20:00:00Z`));
  titles.forEach(add);
  add('Tournage perso', 4);
  assert.ok((await inMonth()).length > 0, '4 tournages : le mois reste ouvert');
  assert.equal((await post('contrat/signer', signBody(await getCode()))).status, 200);

  add("Tournage Lemen's Prod · E", 5);
  assert.equal((await inMonth()).length, 0);
  assert.ok((await slots()).data.creneaux.every((s) => s.day > `${month}-31`), 'on passe au mois suivant');
  assert.equal((await post('checkout', { planId: 'visibilite', email: data.email })).status, 409);
  const late = await cal.call({ secret: cal.secret, action: 'creer', ref: 9, ...firstSlot, minutes: 120, maxParMois: 5, title: "Tournage Lemen's Prod · F" });
  assert.deepEqual(late, { pris: true });
});

test('webhook Stripe : signature vérifiée, inscription sans retour du client, sans doublon, réessai et alerte', async (t) => {
  const { env, cal, mails, post, getCode, signBody } = setup({ STRIPE_WEBHOOK_SECRET: 'whsec_test' });
  assert.equal((await post('contrat/signer', signBody(await getCode()))).status, 200);
  const event = (over = {}, type = 'checkout.session.completed') => ({ type, data: { object: { id: 'cs_test_123456', status: 'complete', payment_status: 'paid', metadata: { contract: '1' }, ...over } } });
  const hook = async (body, { secret = 'whsec_test', ts = Math.floor(Date.now() / 1000), tamper = '' } = {}) => {
    const raw = JSON.stringify(body), v1 = createHmac('sha256', secret).update(`${ts}.${raw}`).digest('hex');
    const request = new Request('https://www.lemensprod.com/api/stripe-webhook', { method: 'POST', headers: { 'stripe-signature': `t=${ts},v1=${v1}` }, body: raw + tamper });
    const r = await webhook({ request, env });
    return { status: r.status, data: await r.json() };
  };

  assert.equal((await hook(event(), { secret: 'faux' })).status, 400);
  assert.equal((await hook(event(), { ts: Math.floor(Date.now() / 1000) - 3600 })).status, 400, 'trop ancien');
  assert.equal((await hook(event(), { tamper: ' ' })).status, 400, 'corps modifié');
  assert.equal((await hook(event({ payment_status: 'unpaid' }))).data.ignored, true);
  assert.equal((await hook(event({ metadata: {} }))).data.ignored, true, 'autre paiement du compte');
  assert.equal(cal.events.length, 0);

  // Agenda en panne : 503 pour que Stripe réessaie, une seule alerte, puis un mot quand c'est inscrit.
  const up = env.agenda, sent = mails.length;
  env.agenda = () => { throw new Error('panne') };
  assert.equal((await hook(event())).status, 503);
  assert.equal((await hook(event())).status, 503);
  env.agenda = up;
  assert.equal((await hook(event({}, 'checkout.session.async_payment_succeeded'))).status, 200);
  assert.equal((await hook(event())).status, 200);
  assert.equal(cal.events.length, 1);
  assert.deepEqual(mails.slice(sent).map((m) => m.subject.split(' :')[0]), ['Tournage à fixer', 'Tournage inscrit']);

  // Retour navigateur et webhook en même temps : un seul événement.
  env.DB.exec("UPDATE tournages SET status = ''");
  cal.events.length = 0;
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(event().data.object)));
  const both = await Promise.all([hook(event()), post('reservation', { session_id: 'cs_test_123456' })]);
  assert.deepEqual(both.map((r) => r.status), [200, 200]);
  assert.equal(cal.events.length, 1);

  // Créneau pris : inutile de réessayer.
  env.DB.exec("UPDATE tournages SET status = ''");
  cal.events.length = 0;
  cal.add('Autre', at('09:00'), at('11:00'));
  assert.equal((await hook(event())).status, 200);
  assert.match(mails.at(-1).subject, /à fixer/);
});
