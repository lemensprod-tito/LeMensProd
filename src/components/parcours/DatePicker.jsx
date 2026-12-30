import { useEffect, useState } from "react";
import { SKIP_CHECKS, SHOOT_MINUTES, slotLabel } from "../../config/parcours";
import { glass, btn, label } from "./ui";

const chip = (on) => `rounded-xl border px-3 py-2.5 text-sm transition ${on ? "bg-neutral-900 border-neutral-900 text-white" : "border-neutral-300 hover:bg-neutral-200"}`;
const fmt = (iso) => new Date(`${iso}T12:00`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });

// Choix de la date du tournage : créneaux libres de l'agenda (/api/agenda), sans aucun détail des rendez-vous.
export default function DatePicker({ plan, slot, setSlot, onNext, onBack }) {
  const [state, setState] = useState({});
  const [tries, setTries] = useState(0);
  const [picked, setPicked] = useState(slot?.day);

  useEffect(() => {
    let alive = true;
    fetch(`/api/agenda?plan=${plan.id}`)
      .then(async (r) => { const out = await r.json(); if (!r.ok) throw new Error(out.error); return out; })
      .then(({ creneaux }) => {
        if (!alive) return;
        setState({ creneaux });
        setSlot((s) => (s && creneaux.some((c) => c.day === s.day && c.start === s.start) ? s : null));
      })
      .catch((e) => alive && setState({ error: e.message || "Le serveur ne répond pas." }));
    return () => { alive = false; };
  }, [plan.id, tries, setSlot]);

  const { creneaux, error } = state;
  const days = [...new Set(creneaux?.map((c) => c.day))];
  const day = days.includes(picked) ? picked : days[0];

  return (
    <div>
      <div className={`${glass} p-5 md:p-6`}>
        {!creneaux && !error && <p className="text-sm text-neutral-500">Recherche des créneaux libres…</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error} <button type="button" className="underline" onClick={() => { setState({}); setTries(tries + 1); }}>Réessayer</button></p>}
        {creneaux && !days.length && <p className="text-sm">Aucun créneau libre pour le moment. Contactez-nous pour fixer une date.</p>}
        {day && (
          <>
            <p className={`${label} mb-3`}>Jour</p>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-64 overflow-y-auto mb-6">
              {days.map((d) => <button key={d} type="button" aria-pressed={d === day} className={chip(d === day)} onClick={() => setPicked(d)}>{fmt(d)}</button>)}
            </div>
            <p className={`${label} mb-3`}>Heure de début</p>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {creneaux.filter((c) => c.day === day).map((c) => {
                const on = slot?.day === c.day && slot.start === c.start;
                return <button key={c.start} type="button" aria-pressed={on} className={chip(on)} onClick={() => setSlot(c)}>{c.start.replace(":", " h ")}</button>;
              })}
            </div>
          </>
        )}
      </div>
      <p className="mt-3 text-xs text-neutral-500">Durée du tournage pour le pack {plan.title} : {SHOOT_MINUTES[plan.id] / 60} h. Votre date est confirmée dès le paiement de la première mensualité.</p>
      {slot && <p className="mt-4 text-sm md:text-base">✓ {slotLabel(slot, plan.id)}.</p>}
      <div className="flex flex-wrap gap-3 justify-between mt-6">
        <button type="button" className="px-8 py-4 rounded-xl md:rounded-2xl border border-neutral-300 text-neutral-700 font-bold uppercase tracking-widest text-[0.65rem] md:text-xs hover:bg-neutral-200 transition" onClick={onBack}>Retour</button>
        <button type="button" className={btn} disabled={!SKIP_CHECKS && !slot} onClick={onNext}>Voir mon contrat</button>
      </div>
    </div>
  );
}
