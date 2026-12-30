// Retour sur le site après le paiement : vérifie auprès de Stripe, puis inscrit le tournage dans l'agenda.
// Si le client ferme la page avant, c'est le webhook (stripe-webhook.js) qui l'inscrit.
import { json, Refus, readBody, run } from '../_lib/util.js';
import { reserver } from '../_lib/reservation.js';

export const onRequestPost = ({ request, env }) => run(async () => {
  if (!env.DB || !env.STRIPE_SECRET_KEY) throw new Refus(503, "La réservation n'est pas disponible pour le moment.");
  const id = String((await readBody(request)).session_id || '');
  if (!/^cs_[A-Za-z0-9_]{5,200}$/.test(id)) throw new Refus(400, 'Demande invalide.');
  const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${id}`, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } });
  if (!res.ok) throw new Refus(502, 'Le paiement ne peut pas être vérifié pour le moment.');
  const session = await res.json();
  if (session.status !== 'complete' || session.payment_status !== 'paid') throw new Refus(402, "Le paiement n'est pas confirmé.");

  const out = await reserver(env, session);
  if (!out) throw new Refus(404, 'Réservation introuvable.');
  return json({ reserve: out.reserve, slot: out.slot, planId: out.planId });
});
