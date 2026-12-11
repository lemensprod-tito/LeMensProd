import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { SKIP_CHECKS, CALENDLY_SHOOT_URL, SHOOT_MINUTES, LEAD_DAYS, slotsFor, toISO, slotLabel } from "../../config/parcours";
import { glass, btn } from "./ui";

// Prochain créneau libre simulé (bouton démo : Calendly ne s'affiche pas dans l'aperçu).
const fakeSlot = (planId) => {
  const d = new Date(); d.setDate(d.getDate() + LEAD_DAYS);
  for (let i = 0; i < 30; i++, d.setDate(d.getDate() + 1)) {
    const s = slotsFor(planId, toISO(d)).find((x) => x.free);
    if (s) return s;
  }
};

// Choix de la date du tournage : widget Calendly intégré (mêmes disponibilités que ton Google Agenda).
export default function DatePicker({ plan, data, slot, setSlot, onNext, onBack }) {
  const box = useRef(null);

  useEffect(() => {
    const url = `${CALENDLY_SHOOT_URL}?hide_gdpr_banner=1&primary_color=000000&text_color=4d5055&background_color=ffffff&name=${encodeURIComponent(data.name || "")}&email=${encodeURIComponent(data.email || "")}&utm_source=Parcours+client&utm_campaign=${plan.id}`;
    const init = () => window.Calendly.initInlineWidget({ url, parentElement: box.current });
    if (window.Calendly) init();
    else {
      const link = document.createElement("link");
      link.href = "https://assets.calendly.com/assets/external/widget.css"; link.rel = "stylesheet";
      document.head.appendChild(link);
      const script = document.createElement("script");
      script.src = "https://assets.calendly.com/assets/external/widget.js"; script.async = true; script.onload = init;
      document.head.appendChild(script);
    }
    // Calendly prévient la page quand la réservation est faite (sans la date : elle sera lue côté serveur).
    const onMsg = (e) => { if (e.origin === "https://calendly.com" && e.data?.event === "calendly.event_scheduled") setSlot({ booked: true }); };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [plan.id, data.name, data.email, setSlot]);

  return (
    <div>
      <div className={`${glass} p-2 md:p-4 overflow-hidden`}>
        <div ref={box} style={{ minWidth: 280, height: 700 }} />
      </div>
      <p className="mt-3 text-xs text-neutral-500">Durée du tournage pour le pack {plan.title} : {SHOOT_MINUTES[plan.id] / 60} h. Elle est confirmée au paiement de la première mensualité.</p>

      {slot && (
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 text-sm md:text-base">
          ✓ Tournage réservé{slot.iso && <> : <strong>{slotLabel(slot)}</strong></>}.
        </motion.p>
      )}
      <div className="flex flex-wrap gap-3 justify-between mt-6">
        <button type="button" className="px-8 py-4 rounded-xl md:rounded-2xl border border-neutral-300 text-neutral-700 font-bold uppercase tracking-widest text-[0.65rem] md:text-xs hover:bg-neutral-200 transition" onClick={onBack}>Retour</button>
        <div className="flex gap-3">
          <button type="button" className="px-5 py-4 rounded-xl md:rounded-2xl border border-dashed border-neutral-400 text-neutral-500 text-[0.65rem] md:text-xs uppercase tracking-widest hover:bg-neutral-200 transition" onClick={() => setSlot(fakeSlot(plan.id))}>Maquette : simuler la réservation</button>
          <button type="button" className={btn} disabled={!SKIP_CHECKS && !slot} onClick={onNext}>Voir mon contrat</button>
        </div>
      </div>
    </div>
  );
}
