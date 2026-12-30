// Webhook Stripe : POST /api/stripe-webhook. Secret : STRIPE_WEBHOOK_SECRET (whsec_…, donné par Stripe).
// Une réponse autre que 2xx fait réessayer Stripe.
import { json, Refus, run, now } from '../_lib/util.js';
import { reserver } from '../_lib/reservation.js';

const EVENTS = ['checkout.session.completed', 'checkout.session.async_payment_succeeded'];
const TOLERANCE = 300;

async function signed(header, raw, secret) {
  const parts = header.split(',').map((p) => p.split('='));
  const t = parts.find(([k]) => k === 't')?.[1];
  if (!t || !(Math.abs(now() - Number(t)) <= TOLERANCE)) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  for (const [k, v] of parts) {
    if (k !== 'v1' || !/^[0-9a-f]{64}$/.test(v)) continue;
    const sig = Uint8Array.from(v.match(/../g), (h) => parseInt(h, 16));
    if (await crypto.subtle.verify('HMAC', key, sig, enc.encode(`${t}.${raw}`))) return true;
  }
  return false;
}

export const onRequestPost = ({ request, env }) => run(async () => {
  if (!env.DB || !env.STRIPE_WEBHOOK_SECRET) throw new Refus(503, 'Webhook non configuré.');
  const raw = await request.text();
  if (!await signed(request.headers.get('stripe-signature') || '', raw, env.STRIPE_WEBHOOK_SECRET)) throw new Refus(400, 'Signature invalide.');
  const event = JSON.parse(raw), session = event.data?.object;
  // Paiement différé pas encore encaissé : Stripe enverra async_payment_succeeded.
  if (!EVENTS.includes(event.type) || session?.payment_status !== 'paid') return json({ ignored: true });
  const out = await reserver(env, session);
  if (!out) { console.error('Paiement sans contrat connu', session.id); return json({ ignored: true }) }
  return json({ reserve: out.reserve }, out.retry ? 503 : 200);
});
