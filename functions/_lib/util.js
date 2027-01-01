// Outils communs aux fonctions Pages (admin et signature du contrat).
export const now = () => Math.floor(Date.now() / 1000);
export const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
export const sixDigits = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });
export class Refus extends Error { constructor(status, msg) { super(msg); this.status = status } }

// En local uniquement : DEV posé par le serveur local ET hôte localhost.
export const isLocal = (req, env) => env.DEV && ['localhost', '127.0.0.1'].includes(new URL(req.url).hostname);

// Lit le corps JSON d'un POST/PUT venant du site lui-même.
export async function readBody(req, max = 20_000) {
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin) throw new Refus(403, 'Origine refusée');
  if (!req.headers.get('content-type')?.startsWith('application/json')) throw new Refus(415, 'JSON attendu');
  const raw = await req.text();
  if (raw.length > max) throw new Refus(413, 'Demande trop volumineuse');
  let b;
  try { b = JSON.parse(raw) } catch { throw new Refus(400, 'JSON invalide') }
  if (!b || typeof b !== 'object') throw new Refus(400, 'JSON invalide');
  return b;
}

// Envoi par Resend (secrets RESEND_API_KEY et MAIL_FROM). env.sendMail le remplace en local et dans les tests.
export async function sendMail(env, { to, subject, text, attachments }) {
  try {
    if (env.sendMail) { await env.sendMail({ to, subject, text, attachments }); return true }
    if (!env.RESEND_API_KEY || !env.MAIL_FROM) { console.error('Envoi impossible : RESEND_API_KEY ou MAIL_FROM manquant'); return false }
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject, text, attachments }),
    });
    if (!r.ok) console.error("Resend a refusé l'envoi", r.status, (await r.text()).slice(0, 300));
    return r.ok;
  } catch (e) { console.error('Envoi impossible', e.message); return false }
}

export async function run(fn) {
  try { return await fn() }
  catch (e) {
    if (e instanceof Refus) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: 'Erreur serveur' }, 500);
  }
}
