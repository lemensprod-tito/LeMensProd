// Signature électronique du contrat : code à 6 chiffres par e-mail, contrat reconstruit côté serveur,
// enregistré en D1 (migrations/0002_contracts.sql), puis copie au client et à CONTRACT_COPY_TO.
import { PLANS, OPTIONS, LEGAL_FORMS, monthlyTotal, buildContract, isSiret, isEmail, isPhone } from '../../src/config/parcours.js';
import { now, sha, sixDigits, json, Refus, readBody, sendMail, isLocal, run } from './util.js';
import { assertFree } from './agenda.js';

const CODE_TTL = 10 * 60, CODE_WAIT = 60, MAX_TRIES = 5, PER_EMAIL_HOUR = 5, PER_IP_HOUR = 20;
const MAX_SIGNATURE = 500_000;

const email = (v) => {
  v = String(v ?? '').trim().toLowerCase();
  if (v.length > 200 || !isEmail(v)) throw new Refus(400, 'Adresse e-mail invalide.');
  return v;
};

async function askCode(b, req, env) {
  const mail = email(b.email), db = env.DB, ip = req.headers.get('cf-connecting-ip') || 'local';
  const old = await db.prepare('SELECT created FROM sign_codes WHERE email = ?').bind(mail).first();
  const wait = old ? old.created + CODE_WAIT - now() : 0;
  if (wait > 0) throw new Refus(429, `Un code vient d'être envoyé. Patientez ${wait} s avant d'en demander un autre.`);
  await db.prepare('DELETE FROM sign_sends WHERE created < ?').bind(now() - 3600).run();
  await db.prepare('INSERT INTO sign_sends (email, ip, created) VALUES (?, ?, ?)').bind(mail, ip, now()).run();
  const n = await db.prepare('SELECT SUM(email = ?) AS e, SUM(ip = ?) AS i FROM sign_sends').bind(mail, ip).first();
  if (n.e > PER_EMAIL_HOUR || n.i > PER_IP_HOUR) throw new Refus(429, 'Trop de codes demandés. Réessayez dans une heure.');
  const code = sixDigits();
  await db.prepare('INSERT OR REPLACE INTO sign_codes (email, hash, created, expires, attempts) VALUES (?, ?, ?, ?, 0)')
    .bind(mail, await sha(`${mail}:${code}`), now(), now() + CODE_TTL).run();
  const sent = await sendMail(env, { to: mail, subject: `Code de signature : ${code}`, text: `Votre code de signature Lemen's Prod : ${code}\nIl expire dans 10 minutes.\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.` });
  if (!sent) {
    await db.prepare('DELETE FROM sign_codes WHERE email = ?').bind(mail).run();
    throw new Refus(502, "Le code n'a pas pu être envoyé. Réessayez ou contactez-nous.");
  }
  return json(isLocal(req, env) ? { ok: true, dev_code: code } : { ok: true });
}

// Tout ce qui entre dans le contrat est revalidé ici, sur une seule ligne et de longueur bornée.
function contractInput(b) {
  const plan = PLANS.find((p) => p.id === b.planId);
  if (!plan) throw new Refus(400, 'Offre inconnue.');
  const qty = Object.fromEntries(OPTIONS.map((o) => [o.id, Math.min(5, Math.max(0, parseInt(b.qty?.[o.id], 10) || 0))]));
  const data = Object.fromEntries(['name', 'role', 'company', 'legalForm', 'siret', 'address', 'email', 'phone']
    .map((k) => [k, String(b.data?.[k] ?? '').replace(/\s+/g, ' ').trim()]));
  if (Object.values(data).some((v) => !v || v.length > 200) || !LEGAL_FORMS.includes(data.legalForm) || !isSiret(data.siret) || !isPhone(data.phone))
    throw new Refus(400, 'Vos informations sont incomplètes ou invalides.');
  data.email = email(data.email);
  const slot = { day: String(b.slot?.day ?? ''), start: String(b.slot?.start ?? '') };
  return { plan, qty, data, slot };
}

async function sign(b, req, env) {
  const { plan, qty, data, slot } = contractInput(b), db = env.DB, mail = data.email;
  if (b.agreed !== true) throw new Refus(400, 'Cochez « Lu et approuvé ».');
  const image = String(b.image ?? '');
  if (image.length > MAX_SIGNATURE || !/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(image)) throw new Refus(400, 'Signature manquante ou invalide.');
  const code = String(b.code ?? '');
  // Vérifié avant de consommer le code : un créneau pris n'oblige pas à en redemander un.
  await assertFree(env, plan.id, slot);

  const row = await db.prepare('UPDATE sign_codes SET attempts = attempts + 1 WHERE email = ? AND expires > ? AND attempts < ? RETURNING hash, attempts')
    .bind(mail, now(), MAX_TRIES).first();
  if (!row) throw new Refus(401, 'Code expiré ou trop d\'essais. Demandez un nouveau code.');
  const left = MAX_TRIES - row.attempts;
  const bad = new Refus(401, `Code incorrect. Il vous reste ${left} essai${left > 1 ? 's' : ''}.`);
  if (row.hash !== await sha(`${mail}:${code}`)) throw bad;
  if (!await db.prepare('DELETE FROM sign_codes WHERE email = ? AND hash = ? RETURNING email').bind(mail, row.hash).first()) throw bad;

  const at = new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'medium', timeZone: 'Europe/Paris' });
  const ip = req.headers.get('cf-connecting-ip') || 'inconnue (serveur local)';
  const text = buildContract({ plan, qty, data, slot, signature: { at, ip } })
    .map((a) => `${a.title}\n${a.paragraphs.join('\n')}`).join('\n\n');
  const { id } = await db.prepare('INSERT INTO contracts (email, plan, qty, monthly, data, text, signature, signed_at, ip) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(mail, plan.id, JSON.stringify(qty), monthlyTotal(plan, qty), JSON.stringify(data), text, image, now(), ip).first();
  await db.prepare('INSERT OR REPLACE INTO tournages (contract, day, start) VALUES (?, ?, ?)').bind(id, slot.day, slot.start).run();

  const copy = {
    subject: `Contrat signé n° ${id} · Lemen's Prod · ${data.company}`,
    text: `CONTRAT DE PRESTATION VIDÉO n° ${id}\n\n${text}\n\nSigné par ${data.name} (${mail}) le ${at}.\nAdresse IP : ${ip}\nCode à usage unique vérifié par e-mail. La signature tracée est jointe.`,
    attachments: [{ filename: 'signature.png', content: image.slice(image.indexOf(',') + 1) }],
  };
  // Le contrat est déjà enregistré : un envoi raté ne l'annule pas, il est signalé à l'écran.
  const mailed = await sendMail(env, { to: mail, ...copy });
  if (!env.CONTRACT_COPY_TO || !await sendMail(env, { to: env.CONTRACT_COPY_TO, ...copy })) console.error(`Copie interne non envoyée pour le contrat ${id}`);
  return json({ id, at, ip, mailed });
}

export const handle = (req, env) => run(async () => {
  if (!env.DB) throw new Refus(503, "La signature n'est pas disponible pour le moment.");
  if (req.method !== 'POST') throw new Refus(405, 'Méthode non permise');
  const path = new URL(req.url).pathname.replace(/^\/api\/contrat\//, '');
  if (path === 'code') return askCode(await readBody(req), req, env);
  if (path === 'signer') return sign(await readBody(req, MAX_SIGNATURE + 10_000), req, env);
  throw new Refus(404, 'Introuvable');
});
