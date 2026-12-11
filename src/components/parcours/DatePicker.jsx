import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { SKIP_CHECKS, SHOOT_MINUTES, LEAD_DAYS, MAX_DAYS, slotsFor, isDayAvailable, toISO, fmtDay, fmtTime, slotLabel } from "../../config/parcours";
import { glass, btn, label } from "./ui";

const WEEK = ["L", "M", "M", "J", "V", "S", "D"];

// Calendrier de choix du tournage : mois à gauche, créneaux du jour à droite.
export default function DatePicker({ plan, slot, setSlot, onNext, onBack }) {
  const today = useMemo(() => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; }, []);
  const min = useMemo(() => { const d = new Date(today); d.setDate(d.getDate() + LEAD_DAYS); return toISO(d); }, [today]);
  const max = useMemo(() => { const d = new Date(today); d.setDate(d.getDate() + MAX_DAYS); return toISO(d); }, [today]);
  const [month, setMonth] = useState(() => { const d = slot ? new Date(`${slot.iso}T12:00`) : new Date(min + "T12:00"); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [day, setDay] = useState(slot?.iso || null);

  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7; // semaine qui commence le lundi
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => toISO(new Date(month.getFullYear(), month.getMonth(), i + 1)))];
  const ok = (iso) => iso >= min && iso <= max && isDayAvailable(plan.id, iso);
  const canPrev = toISO(new Date(month.getFullYear(), month.getMonth(), 0)) >= min;
  const canNext = toISO(new Date(month.getFullYear(), month.getMonth() + 1, 1)) <= max;
  const move = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const slots = day ? slotsFor(plan.id, day) : [];
  const h = SHOOT_MINUTES[plan.id] / 60;

  return (
    <div>
      <p className="mb-4 text-xs text-neutral-500">Disponibilités simulées dans cette maquette. Le vrai calendrier sera relié à ton Google Agenda.</p>
      <div className={`${glass} p-5 md:p-8 grid md:grid-cols-[1fr_16rem] gap-8`}>
        <div>
          <div className="flex items-center justify-between mb-4">
            <button type="button" onClick={() => move(-1)} disabled={!canPrev} aria-label="Mois précédent" className="w-10 h-10 rounded-full border border-neutral-300 hover:bg-neutral-200 disabled:opacity-30">‹</button>
            <p className="text-sm font-bold uppercase tracking-widest" aria-live="polite">{month.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</p>
            <button type="button" onClick={() => move(1)} disabled={!canNext} aria-label="Mois suivant" className="w-10 h-10 rounded-full border border-neutral-300 hover:bg-neutral-200 disabled:opacity-30">›</button>
          </div>
          <div className="grid grid-cols-7 gap-y-1.5 text-center">
            {WEEK.map((w, i) => <span key={i} className={`${label} !text-[0.6rem] py-2`}>{w}</span>)}
            {cells.map((iso, i) => iso === null ? <span key={`e${i}`} /> : (
              <button
                key={iso} type="button" disabled={!ok(iso)} onClick={() => setDay(iso)} aria-label={fmtDay(iso)} aria-pressed={day === iso}
                className={`w-8 h-8 mx-auto rounded-full text-sm transition ${day === iso ? "bg-neutral-900 text-white" : ok(iso) ? "hover:bg-neutral-200 font-medium" : "text-neutral-300 cursor-not-allowed"}`}
              >{Number(iso.slice(8))}</button>
            ))}
          </div>
        </div>

        <div className="md:border-l md:border-neutral-200 md:pl-8">
          <p className={`${label} mb-1`}>Durée du tournage</p>
          <p className="text-sm mb-5">{h.toLocaleString("fr-FR")} h · pack {plan.title}</p>
          {!day ? (
            <p className="text-sm text-neutral-500">Choisissez un jour pour voir les créneaux.</p>
          ) : (
            <motion.div key={day} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
              <p className={`${label} mb-3`}>{fmtDay(day)}</p>
              <ul className="space-y-2">
                {slots.map((s) => {
                  const on = slot?.iso === s.iso && slot?.start === s.start;
                  return (
                    <li key={s.start}>
                      <button type="button" disabled={!s.free} onClick={() => setSlot(s)} aria-pressed={on}
                        className={`w-full py-3 rounded-xl text-sm border transition ${on ? "bg-neutral-900 text-white border-neutral-900" : s.free ? "border-neutral-300 hover:border-neutral-900" : "border-neutral-200 text-neutral-300 line-through cursor-not-allowed"}`}>
                        {fmtTime(s.start)} – {fmtTime(s.end)}{!s.free && " · complet"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          )}
        </div>
      </div>

      {slot && (
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 text-sm md:text-base">
          Tournage prévu : <strong>{slotLabel(slot)}</strong>.
          <span className="block text-xs text-neutral-500 mt-1">La date est confirmée au paiement de la première mensualité.</span>
        </motion.p>
      )}
      <div className="flex gap-3 justify-between mt-6">
        <button type="button" className="px-8 py-4 rounded-xl md:rounded-2xl border border-neutral-300 text-neutral-700 font-bold uppercase tracking-widest text-[0.65rem] md:text-xs hover:bg-neutral-200 transition" onClick={onBack}>Retour</button>
        <button type="button" className={btn} disabled={!SKIP_CHECKS && !slot} onClick={onNext}>Voir mon contrat</button>
      </div>
    </div>
  );
}
