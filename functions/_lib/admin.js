// API de l'espace admin (CRM). Appelée par functions/api/admin/[[path]].js ; testée en local avec un D1 simulé.
// Connexion sans mot de passe : code à 6 chiffres à usage unique envoyé par e-mail à une adresse de admin_users.
import { now, hex, sha, sixDigits, json, Refus, sendMail, isLocal, run } from './util.js';

const CODE_TTL = 10 * 60, CODE_WAIT = 60, SESSION_TTL = 30 * 86400, MAX_TRIES = 5;
const COOKIE_PATH = '/api/admin';

const STAGES = ['À démarcher', 'Contacté', 'Rendez-vous', 'Devis envoyé', 'Signé', 'En production', 'Livré', 'Suivi après projet', 'Perdu'];
const SOURCES = ['Instagram', 'Bouche-à-oreille', 'Démarchage direct', 'LinkedIn', 'Recommandation', 'Réseau local', 'Autre'];
const TESTIMONIALS = ['Pas encore demandé', 'Demandé', 'Reçu'];
const COLS = 'company, contact, email, phone, web, sector, source, stage, service, amount, action, next_followup, last_contact, shoot, delivery, testimonial, to_check, notes';

const text = (v, label, max = 200, required = false) => {
  if (v == null) v = '';
  if (typeof v !== 'string' || v.length > max) throw new Refus(400, `${label} : texte trop long ou invalide`);
  v = v.trim();
  if (required && !v) throw new Refus(400, `${label} : obligatoire`);
  return v;
};
const email = (v) => {
  v = text(v, 'E-mail', 200, true).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new Refus(400, 'E-mail invalide');
  return v;
};
const oneOf = (v, list, label, empty = false) => {
  v = text(v, label, 60);
  if (!(v ? list.includes(v) : empty)) throw new Refus(400, `${label} invalide`);
  return v;
};
const date = (v, label) => {
  v = text(v, label, 10);
  if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Refus(400, `${label} invalide`);
  return v;
};
function prospect(b) {
  const amount = b.amount === '' || b.amount == null ? null : Number(b.amount);
  if (amount !== null && !(Number.isFinite(amount) && amount >= 0 && amount < 1e9)) throw new Refus(400, 'Montant invalide');
  const mail = text(b.email, 'E-mail', 200);
  if (mail) email(mail);
  return [text(b.company, 'Entreprise', 120, true), text(b.contact, 'Contact', 120), mail, text(b.phone, 'Téléphone', 40), text(b.web, 'Web', 200),
    text(b.sector, 'Secteur', 120), oneOf(b.source, SOURCES, 'Source', true), oneOf(b.stage ?? STAGES[0], STAGES, 'Étape'), text(b.service, 'Prestation', 300), amount,
    text(b.action, 'Action à faire', 300), date(b.next_followup, 'Prochaine relance'), date(b.last_contact, 'Dernier contact'),
    date(b.shoot, 'Tournage'), date(b.delivery, 'Livraison prévue'), oneOf(b.testimonial ?? TESTIMONIALS[0], TESTIMONIALS, 'Témoignage'),
    Number(b.to_check) ? 1 : 0, text(b.notes, 'Notes', 5000)];
}

const cookie = (req, value, age) =>
  `admin_session=${value}; Path=${COOKIE_PATH}; HttpOnly; SameSite=Strict; Max-Age=${age}${new URL(req.url).protocol === 'https:' ? '; Secure' : ''}`;

async function sessionUser(req, db) {
  const token = /(?:^|;\s*)admin_session=([a-f0-9]{64})/.exec(req.headers.get('cookie') || '')?.[1];
  if (!token) return null;
  return db.prepare('SELECT u.id, u.name, s.hash FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id WHERE s.hash = ? AND s.expires > ?')
    .bind(await sha(token), now()).first();
}

// Envoi du code : env.sendCode en local et dans les tests, sinon Resend.
async function deliver(env, mail, code) {
  if (env.sendCode) return env.sendCode(mail, code);
  await sendMail(env, { to: mail, subject: `Code de connexion : ${code}`, text: `Ton code de connexion Lemen's Prod : ${code}\nIl expire dans 10 minutes.` });
}

async function askCode(b, req, env) {
  const mail = email(b.email), db = env.DB;
  if (!await db.prepare('SELECT 1 AS x FROM admin_users WHERE email = ?').bind(mail).first()) return json({ ok: true });
  const old = await db.prepare('SELECT created FROM admin_codes WHERE email = ?').bind(mail).first();
  if (old && now() - old.created < CODE_WAIT) return json({ ok: true });
  const code = sixDigits();
  await db.prepare('INSERT OR REPLACE INTO admin_codes (email, hash, created, expires, attempts) VALUES (?, ?, ?, ?, 0)')
    .bind(mail, await sha(`${mail}:${code}`), now(), now() + CODE_TTL).run();
  await deliver(env, mail, code);
  // Le code n'est renvoyé au navigateur qu'en développement local (DEV posé par le serveur local + hôte localhost).
  return json(isLocal(req, env) ? { ok: true, dev_code: code } : { ok: true });
}

async function login(req, b, env) {
  const mail = email(b.email), db = env.DB, code = text(b.code, 'Code', 6, true);
  const row = await db.prepare('UPDATE admin_codes SET attempts = attempts + 1 WHERE email = ? AND expires > ? AND attempts < ? RETURNING hash, attempts')
    .bind(mail, now(), MAX_TRIES).first();
  if (!row) {
    const c = await db.prepare('SELECT created, expires FROM admin_codes WHERE email = ?').bind(mail).first();
    if (c && c.expires > now()) {
      const wait = c.created + CODE_WAIT - now();
      throw new Refus(429, `Trop d'essais. Redemande un code${wait > 0 ? ` dans ${wait} s` : ''}.`);
    }
    throw new Refus(401, 'Code expiré. Redemande un code.');
  }
  const left = MAX_TRIES - row.attempts;
  const bad = new Refus(401, `Code faux. Il te reste ${left} essai${left > 1 ? 's' : ''}.`);
  if (row.hash !== await sha(`${mail}:${code}`)) throw bad;
  if (!await db.prepare('DELETE FROM admin_codes WHERE email = ? AND hash = ? RETURNING email').bind(mail, row.hash).first()) throw bad;
  const user = await db.prepare('SELECT id FROM admin_users WHERE email = ?').bind(mail).first();
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await db.prepare('INSERT INTO admin_sessions (hash, user_id, expires) VALUES (?, ?, ?)').bind(await sha(token), user.id, now() + SESSION_TTL).run();
  return json({ ok: true }, 200, { 'set-cookie': cookie(req, token, SESSION_TTL) });
}

async function route(req, env) {
  const url = new URL(req.url), db = env.DB, method = req.method;
  const [res, id, extra] = url.pathname.replace(/^\/api\/admin\/?/, '').split('/');
  let b = {};
  if (method !== 'GET') {
    const origin = req.headers.get('origin');
    if (origin && origin !== url.origin) throw new Refus(403, 'Origine refusée');
    if (!req.headers.get('content-type')?.startsWith('application/json')) throw new Refus(415, 'JSON attendu');
    try { b = await req.json() } catch { throw new Refus(400, 'JSON invalide') }
    if (!b || typeof b !== 'object') throw new Refus(400, 'JSON invalide');
  }
  if (method === 'POST' && res === 'code' && !id) return askCode(b, req, env);
  if (method === 'POST' && res === 'login' && !id) return login(req, b, env);

  // Tout le reste exige une session admin : aucune donnée n'est servie sans connexion.
  const me = await sessionUser(req, db);
  if (!me) throw new Refus(401, 'Connexion requise');
  if (method === 'GET' && res === 'me' && !id) return json({ name: me.name });
  if (method === 'POST' && res === 'logout' && !id) {
    await db.prepare('DELETE FROM admin_sessions WHERE hash = ?').bind(me.hash).run();
    return json({ ok: true }, 200, { 'set-cookie': cookie(req, '', 0) });
  }
  if (res !== 'prospects' || extra || (id && !/^\d+$/.test(id))) throw new Refus(404, 'Introuvable');

  if (method === 'GET') {
    if (!id) {
      const { results } = await db.prepare("SELECT id, company, contact, sector, stage, action, next_followup FROM prospects ORDER BY stage = 'Perdu', next_followup = '', next_followup, company").all();
      return json(results);
    }
    const p = await db.prepare('SELECT * FROM prospects WHERE id = ?').bind(Number(id)).first();
    if (!p) throw new Refus(404, 'Introuvable');
    return json(p);
  }
  if (method === 'POST' && !id) {
    const p = await db.prepare(`INSERT INTO prospects (${COLS}) VALUES (${COLS.split(',').map(() => '?')}) RETURNING id`).bind(...prospect(b)).first();
    return json({ id: p.id }, 201);
  }
  if (method === 'PUT' && id) {
    const set = COLS.split(', ').map((c) => `${c} = ?`).join(', ');
    const p = await db.prepare(`UPDATE prospects SET ${set} WHERE id = ? RETURNING id`).bind(...prospect(b), Number(id)).first();
    if (!p) throw new Refus(404, 'Introuvable');
    return json({ id: p.id });
  }
  throw new Refus(405, 'Méthode non permise');
}

export const handle = (req, env) => run(() => route(req, env));
