import { useState, useEffect, useRef } from "react";
import { motion, animate } from "framer-motion";
import { OPTIONS, COMMITMENT_MONTHS, slotShort } from "../../config/parcours";

// Nombre qui défile vers sa nouvelle valeur.
const Count = ({ value }) => {
  const [v, setV] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const c = animate(prev.current, value, { duration: 0.8, ease: "easeOut", onUpdate: (x) => { prev.current = x; setV(Math.round(x)); } });
    return () => c.stop();
  }, [value]);
  return v.toLocaleString("fr-FR");
};

// Récapitulatif de la commande, visible à toutes les étapes (colonne de droite sur ordinateur).
export default function Recap({ plan, qty, monthly, slot }) {
  const opts = OPTIONS.filter((o) => qty[o.id] > 0);
  return (
    <motion.aside initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }} className="bg-neutral-900 text-white rounded-2xl md:rounded-[2rem] p-6 md:p-8 shadow-2xl" aria-label="Récapitulatif">
      <p className="text-[0.65rem] font-bold uppercase tracking-widest text-neutral-400">Votre abonnement</p>
      <motion.h2 key={plan.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-2xl font-light tracking-tight mt-1">{plan.title}</motion.h2>
      <p className="flex items-baseline gap-1 mt-3">
        <span className="text-4xl font-light tracking-tight"><Count value={monthly} /></span>
        <span className="text-xl font-light">€</span>
        <span className="text-sm text-neutral-400 ml-1">/ mois</span>
      </p>
      <div className="hidden lg:block">
        <ul className="mt-5 space-y-2 text-sm text-neutral-300">
          {plan.features.map((f) => <li key={f}>– {f}</li>)}
          {opts.map((o) => <li key={o.id}>– {qty[o.id]} × {o.label.toLowerCase()}</li>)}
        </ul>
        <dl className="mt-6 pt-5 border-t border-neutral-700 text-sm space-y-2">
          {slot && <div className="flex justify-between"><dt className="text-neutral-400">Tournage</dt><dd>{slotShort(slot)}</dd></div>}
          <div className="flex justify-between"><dt className="text-neutral-400">Engagement</dt><dd>{COMMITMENT_MONTHS} mois</dd></div>
          <div className="flex justify-between"><dt className="text-neutral-400">Total sur {COMMITMENT_MONTHS} mois</dt><dd className="font-bold"><Count value={monthly * COMMITMENT_MONTHS} /> €</dd></div>
        </dl>
        <p className="mt-5 text-xs text-neutral-500">Contrat signé en ligne · paiement par carte via Stripe</p>
      </div>
    </motion.aside>
  );
}
