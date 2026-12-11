// Cloudflare Pages Function : crée la session de paiement Stripe (abonnement mensuel).
// Clé secrète : variable d'environnement STRIPE_SECRET_KEY (Cloudflare, ou .dev.vars en local). Jamais dans le dépôt.
import { PLANS, OPTIONS, monthlyTotal } from "../../src/config/parcours.js";

export async function onRequestPost({ request, env }) {
  if (!env.STRIPE_SECRET_KEY) return json({ error: "Stripe n'est pas configuré." }, 503);

  const body = await request.json().catch(() => null);
  const plan = PLANS.find((p) => p.id === body?.planId);
  const email = String(body?.email || "");
  if (!plan || !/^\S+@\S+\.\S+$/.test(email)) return json({ error: "Demande invalide." }, 400);

  // Le prix est recalculé ici : on ne fait jamais confiance au montant envoyé par le navigateur.
  const qty = Object.fromEntries(OPTIONS.map((o) => [o.id, Math.min(5, Math.max(0, parseInt(body?.qty?.[o.id], 10) || 0))]));
  const amount = monthlyTotal(plan, qty) * 100;

  const origin = new URL(request.url).origin;
  const form = new URLSearchParams({
    mode: "subscription",
    customer_email: email,
    success_url: `${origin}/commencer/?paiement=ok`,
    cancel_url: `${origin}/commencer/?paiement=annule`,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": String(amount),
    "line_items[0][price_data][recurring][interval]": "month",
    "line_items[0][price_data][product_data][name]": `Lemen's Prod · abonnement vidéo ${plan.title}`,
    "metadata[plan]": plan.id,
    "metadata[company]": String(body?.company || "").slice(0, 200),
    "subscription_data[metadata][plan]": plan.id,
  });

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
  });
  const session = await res.json();
  if (!res.ok) return json({ error: "Stripe a refusé la demande." }, 502);
  return json({ url: session.url });
}

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
