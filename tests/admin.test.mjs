// node --test tests/   (aucune donnée réelle : adresses en .test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/admin/[[path]].js';
import { openDB } from '../scripts/d1-local.mjs';

const ADMIN = 'admin@exemple.test';
function setup(extra = {}) {
  const codes = {}, DB = openDB(), env = { DB, sendCode: (m, c) => { codes[m] = c }, ...extra };
  DB.exec(`INSERT INTO admin_users (email, name) VALUES ('${ADMIN}', 'Admin Test')`);
  const call = async (path, { body, cookie, method = body ? 'POST' : 'GET', headers = {}, host = 'https://www.lemensprod.com' } = {}) => {
    const r = await onRequest({ env, request: new Request(`${host}/api/admin/${path}`, { method, headers: { ...(body && { 'content-type': 'application/json' }), ...(cookie && { cookie }), ...headers }, body: body && JSON.stringify(body) }) });
    return { status: r.status, data: await r.json(), cookie: r.headers.get('set-cookie') };
  };
  const login = async () => {
    await call('code', { body: { email: ADMIN } });
    const r = await call('login', { body: { email: ADMIN, code: codes[ADMIN] } });
    assert.equal(r.status, 200);
    assert.match(r.cookie, /HttpOnly; SameSite=Strict; Max-Age=\d+; Secure/);
    assert.match(r.cookie, /Path=\/api\/admin;/);
    return r.cookie.split(';')[0];
  };
  return { env, codes, call, login };
}

test('sans connexion, aucune donnée ni écriture', async () => {
  const { call, env } = setup();
  await env.DB.exec("INSERT INTO prospects (company) VALUES ('Secret Fictif')");
  const fiche = { company: 'X' };
  for (const [path, opts] of [['me'], ['prospects'], ['prospects/1'], ['prospects', { body: fiche }], ['prospects/1', { method: 'PUT', body: fiche }], ['logout', { body: {} }]]) {
    const r = await call(path, opts);
    assert.equal(r.status, 401, path);
    assert.ok(!JSON.stringify(r.data).includes('Secret'));
  }
  assert.equal((await call('prospects', { cookie: 'admin_session=' + 'a'.repeat(64) })).status, 401);
  assert.equal((await call('prospects', { cookie: 'admin_session=nimporte' })).status, 401);
});

test('connexion : code à usage unique, 5 essais, expiration, adresse inconnue muette, code non exposé en ligne', async () => {
  const { env, codes, call } = setup({ DEV: true });
  const body = { email: ADMIN };
  assert.deepEqual((await call('code', { body: { email: 'inconnu@exemple.test' } })).data, { ok: true });
  assert.equal(codes['inconnu@exemple.test'], undefined);
  assert.deepEqual((await call('code', { body })).data, { ok: true }, 'DEV seul ne suffit pas hors localhost');
  await env.DB.exec('DELETE FROM admin_codes');
  assert.match((await call('code', { body, host: 'http://localhost:8790' })).data.dev_code, /^\d{6}$/);
  const good = codes[ADMIN], wrong = good === '000000' ? '111111' : '000000';
  assert.match((await call('login', { body: { ...body, code: wrong } })).data.error, /Il te reste 4 essais/);
  for (let i = 0; i < 4; i++) await call('login', { body: { ...body, code: wrong } });
  const blocked = await call('login', { body: { ...body, code: good } });
  assert.equal(blocked.status, 429);
  await env.DB.exec('UPDATE admin_codes SET created = created - 61');
  await call('code', { body });
  assert.equal((await call('login', { body: { ...body, code: codes[ADMIN] } })).status, 200);
  assert.equal((await call('login', { body: { ...body, code: codes[ADMIN] } })).status, 401, 'usage unique');
  await call('code', { body });
  await env.DB.exec('UPDATE admin_codes SET expires = 0');
  assert.match((await call('login', { body: { ...body, code: codes[ADMIN] } })).data.error, /expiré/);
});

test('CRM : lecture, création, modification, déconnexion, validation', async () => {
  const { call, login } = setup();
  const t = await login();
  assert.equal((await call('me', { cookie: t })).data.name, 'Admin Test');
  const fiche = { company: 'Prospect Fictif', stage: 'Contacté', next_followup: '2026-12-20', notes: 'note' };
  const made = await call('prospects', { cookie: t, body: fiche });
  assert.equal(made.status, 201);
  await call('prospects', { cookie: t, body: { company: 'Sans date' } });
  await call('prospects', { cookie: t, body: { company: 'Perdu Fictif', stage: 'Perdu', next_followup: '2026-12-01' } });
  assert.deepEqual((await call('prospects', { cookie: t })).data.map((p) => p.company), ['Prospect Fictif', 'Sans date', 'Perdu Fictif']);
  assert.equal((await call(`prospects/${made.data.id}`, { cookie: t, method: 'PUT', body: { ...fiche, stage: 'Signé', amount: 450, to_check: '1' } })).status, 200);
  const one = (await call(`prospects/${made.data.id}`, { cookie: t })).data;
  assert.deepEqual([one.stage, one.amount, one.to_check, one.notes], ['Signé', 450, 1, 'note']);
  for (const bad of [{ stage: 'Inconnue' }, { company: '' }, { next_followup: 'demain' }, { amount: -5 }, { email: 'pas-un-mail' }, { source: 'Pub' }, { notes: 'x'.repeat(5001) }])
    assert.equal((await call('prospects', { cookie: t, body: { ...fiche, ...bad } })).status, 400, JSON.stringify(bad));
  assert.equal((await call('prospects/999', { cookie: t })).status, 404);
  assert.equal((await call('prospects', { cookie: t, body: fiche, headers: { origin: 'https://pirate.test' } })).status, 403);
  assert.equal((await call('prospects/abc', { cookie: t })).status, 404);
  await call('logout', { cookie: t, body: {} });
  assert.equal((await call('prospects', { cookie: t })).status, 401);
});
