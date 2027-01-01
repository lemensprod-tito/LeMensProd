// Agenda des tournages : le script Google (scripts/google-agenda.gs), appelé uniquement d'ici.
// Secrets : AGENDA_URL (adresse de l'application Web) et AGENDA_SECRET. env.agenda le remplace en local et dans les tests.
import { SHOOT_RULES, SHOOT_MINUTES } from '../../src/config/parcours.js';
import { Refus } from './util.js';

const indisponible = () => new Refus(503, "L'agenda n'est pas disponible pour le moment. Réessayez plus tard ou contactez-nous.");

export async function agenda(env, payload) {
  const body = { ...payload, secret: env.AGENDA_SECRET };
  let out;
  try {
    if (env.agenda) out = await env.agenda(body);
    else {
      if (!env.AGENDA_URL || !env.AGENDA_SECRET) { console.error('AGENDA_URL ou AGENDA_SECRET manquant'); throw indisponible() }
      const r = await fetch(env.AGENDA_URL, { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
      out = await r.json();
    }
  } catch (e) {
    if (e instanceof Refus) throw e;
    console.error('Agenda injoignable', e.message);
    throw indisponible();
  }
  if (out.erreur) { console.error('Agenda :', out.erreur); throw indisponible() }
  return out;
}

export const freeSlots = async (env, planId) =>
  (await agenda(env, { action: 'libres', regles: SHOOT_RULES, minutes: SHOOT_MINUTES[planId] })).creneaux;

export const assertFree = async (env, planId, slot) => {
  if (!(await freeSlots(env, planId)).some((s) => s.day === slot?.day && s.start === slot?.start))
    throw new Refus(409, "Ce créneau n'est plus disponible. Choisissez une autre date.");
};
