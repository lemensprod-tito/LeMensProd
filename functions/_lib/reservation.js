// Inscription du tournage d'un contrat payé, commune au retour sur le site et au webhook Stripe.
// Sans doublon : statut en base, et le script Google ne crée qu'un événement par contrat.
import { PLANS, SHOOT_MINUTES, SHOOT_RULES, slotLabel } from '../../src/config/parcours.js';
import { Refus, sendMail } from './util.js';
import { agenda } from './agenda.js';

// session : session Stripe Checkout déjà vérifiée et payée. Renvoie null si elle ne correspond à aucun contrat.
export async function reserver(env, session) {
  const row = await env.DB.prepare('SELECT c.id, c.plan, c.data, t.day, t.start, t.status FROM contracts c JOIN tournages t ON t.contract = c.id WHERE c.id = ?')
    .bind(Number(session.metadata?.contract) || 0).first();
  if (!row) return null;
  const slot = { day: row.day, start: row.start }, done = { slot, planId: row.plan };
  if (row.status === 'reserve') return { ...done, reserve: true };

  const plan = PLANS.find((p) => p.id === row.plan), d = JSON.parse(row.data);
  let out = {};
  try {
    out = await agenda(env, {
      action: 'creer', ref: row.id, ...slot, minutes: SHOOT_MINUTES[row.plan], maxParMois: SHOOT_RULES.maxParMois,
      title: `Tournage Lemen's Prod · ${d.company} (${plan.title})`, location: d.address,
      description: `${d.name}, ${d.role}\n${d.phone}\n${d.email}\nContrat n° ${row.id}`,
    });
  } catch (e) { if (!(e instanceof Refus)) throw e }

  const notify = (subject, text) => env.CONTRACT_COPY_TO && sendMail(env, { to: env.CONTRACT_COPY_TO, subject, text });
  const client = `${d.company} (${d.name}, ${d.phone}, ${d.email})`, quand = slotLabel(slot, row.plan);
  if (out.cree) {
    const before = await env.DB.prepare('SELECT status FROM tournages WHERE contract = ?').bind(row.id).first();
    await env.DB.prepare("UPDATE tournages SET status = 'reserve' WHERE contract = ?").bind(row.id).run();
    if (before.status === 'a_fixer') await notify(`Tournage inscrit : contrat n° ${row.id}`, `Le tournage de ${client}, ${quand}, est maintenant dans l'agenda.`);
    return { ...done, reserve: true };
  }
  // Payé mais pas inscrit : Tito est prévenu une fois. retry : réessayer a un sens (agenda en panne, pas créneau pris).
  const first = await env.DB.prepare("UPDATE tournages SET status = 'a_fixer' WHERE contract = ? AND status = '' RETURNING contract").bind(row.id).first();
  if (first) await notify(`Tournage à fixer : contrat n° ${row.id} payé, non inscrit à l'agenda`,
    `${client} a payé, mais le tournage du ${quand} n'a pas pu être inscrit.\n` + (out.pris
      ? 'Le créneau est pris ou le plafond du mois est atteint : contactez le client.'
      : "L'agenda est injoignable : de nouveaux essais sont faits automatiquement. Vérifiez l'agenda avant de l'ajouter à la main."));
  return { ...done, reserve: false, retry: !out.pris };
}
