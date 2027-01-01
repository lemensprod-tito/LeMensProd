// Cloudflare Pages Function : crée la session de paiement Stripe (abonnement mensuel).
// Clé secrète : variable d'environnement STRIPE_SECRET_KEY (Cloudflare, ou .dev.vars en local). Jamais dans le dépôt.
import { PLANS } from "../../src/config/parcours.js";
import { assertFree } from "../_lib/agenda.js";

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: "Le paiement n'est pas disponible pour le moment." }, 503);

  const body = await request.json().catch(() => null);
  const plan = PLANS.find((p) => p.id === body?.planId);
  const email = String(body?.email || "").trim().toLowerCase();
  if (!plan || !/^\S+@\S+\.\S+$/.test(email)) return json({ error: "Demande invalide." }, 400);

  // Pas de paiement sans contrat signé ; le montant et les options sont ceux du contrat, jamais ceux du navigateur.
  const contract = await env.DB.prepare("SELECT id, monthly, data FROM contracts WHERE email = ? AND plan = ? ORDER BY id DESC LIMIT 1").bind(email, plan.id).first();
  if (!contract) return json({ error: "Aucun contrat signé pour cet e-mail et ce pack. Signez d'abord le contrat." }, 403);
  if (!env.STRIPE_SECRET_KEY) return json({ error: "Le paiement n'est pas configuré." }, 503);
  // Le créneau du contrat doit être encore libre au moment de payer.
  const slot = await env.DB.prepare("SELECT day, start FROM tournages WHERE contract = ?").bind(contract.id).first();
  try { await assertFree(env, plan.id, slot); } catch (e) { return json({ error: e.message }, e.status || 500); }

  const origin = new URL(request.url).origin;
  const form = new URLSearchParams({
    mode: "subscription",
    customer_email: email,
    success_url: `${origin}/commencer/?paiement=ok&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/commencer/?paiement=annule`,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": String(contract.monthly * 100),
    "line_items[0][price_data][recurring][interval]": "month",
    "line_items[0][price_data][product_data][name]": `Lemen's Prod · abonnement vidéo ${plan.title}`,
    "metadata[plan]": plan.id,
    "metadata[company]": JSON.parse(contract.data).company,
    "metadata[contract]": String(contract.id),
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
