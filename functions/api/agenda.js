// Créneaux libres pour un pack : GET /api/agenda?plan=visibilite
import { PLANS } from '../../src/config/parcours.js';
import { json, Refus, run } from '../_lib/util.js';
import { freeSlots } from '../_lib/agenda.js';

export const onRequestGet = ({ request, env }) => run(async () => {
  const plan = PLANS.find((p) => p.id === new URL(request.url).searchParams.get('plan'));
  if (!plan) throw new Refus(400, 'Offre inconnue.');
  return json({ creneaux: await freeSlots(env, plan.id) });
});
