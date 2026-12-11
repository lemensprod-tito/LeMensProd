// Étape 1 : choix de l'offre et des options, avec barre de total fixe en bas.
import { motion } from "framer-motion";
import { PLANS, OPTIONS, COMMITMENT_MONTHS, eur } from "../../config/parcours";
import { Reassurance, Proof, HowItWorks, Logos, Faq } from "./Infos";
import { Title, glass, btn, label, Check } from "./ui";

const SUB = `Un tournage professionnel chez vous, puis des vidéos prêtes à publier chaque mois. Engagement de ${COMMITMENT_MONTHS} mois, puis mois par mois.`;

const PlanCards = ({ planId, setPlanId, id }) => (
  <div id={id} className="grid md:grid-cols-3 gap-4 md:gap-6 mb-6" role="radiogroup" aria-label="Offre">
    {PLANS.map((p, i) => {
      const on = p.id === planId;
      return (
        <motion.button
          key={p.id} type="button" role="radio" aria-checked={on}
          initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 + i * 0.15, duration: 0.8, ease: "easeOut" }}
          whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }}
          onClick={() => setPlanId(p.id)}
          className={`relative text-left p-6 md:p-7 rounded-2xl md:rounded-[2rem] transition ${on ? "bg-neutral-900 text-white shadow-2xl" : `${glass} hover:shadow-md`}`}
        >
          {p.badge && <span className="absolute top-0 left-6 -translate-y-1/2 bg-white text-neutral-900 whitespace-nowrap px-4 py-1.5 rounded-full text-[0.65rem] font-bold uppercase tracking-widest shadow-md">{p.badge}</span>}
          <h2 className="text-2xl md:text-3xl font-light tracking-tight">{p.title}</h2>
          <p className={`text-sm mt-1 mb-5 ${on ? "text-neutral-400" : "text-neutral-500"}`}>{p.desc}</p>
          <p className="flex items-baseline gap-1 mb-6"><span className="text-4xl md:text-5xl font-light tracking-tight">{p.price}</span><span className="text-xl font-light">€</span><span className={`text-sm ml-1 ${on ? "text-neutral-400" : "text-neutral-500"}`}>/ mois</span></p>
          <ul className="space-y-3">
            {p.features.map((f) => (
              <li key={f} className="flex items-start gap-3 text-sm"><Check /><span className={on ? "text-neutral-300" : "text-neutral-600"}>{f}</span></li>
            ))}
          </ul>
        </motion.button>
      );
    })}
  </div>
);

const Options = ({ qty, setQ, flat }) => (
  <div className={flat ? "" : `${glass} p-5 mb-6`}>
    <h2 className={`${label} mb-3`}>Options (par mois)</h2>
    {OPTIONS.map((o) => (
      <div key={o.id} className="flex items-center justify-between py-2">
        <span className="text-sm">{o.label} <span className="text-neutral-500">+ {eur(o.price)}</span></span>
        <span className="flex items-center gap-3">
          <button type="button" aria-label={`Retirer : ${o.label}`} onClick={() => setQ(o.id, -1)} className="w-9 h-9 rounded-full border border-neutral-300 text-lg hover:bg-neutral-200">−</button>
          <span className="w-4 text-center" aria-live="polite">{qty[o.id]}</span>
          <button type="button" aria-label={`Ajouter : ${o.label}`} onClick={() => setQ(o.id, 1)} className="w-9 h-9 rounded-full border border-neutral-300 text-lg hover:bg-neutral-200">+</button>
        </span>
      </div>
    ))}
  </div>
);

// Barre de total fixe en bas de l'écran (remplace le bloc noir sur la première étape).
const TotalBar = ({ plan, monthly, onNext }) => (
  <motion.div initial={{ y: 80 }} animate={{ y: 0 }} transition={{ delay: 0.6, duration: 0.6, ease: "easeOut" }} className="fixed bottom-0 inset-x-0 z-40 bg-white/90 backdrop-blur border-t border-neutral-200">
    <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-3 flex items-center justify-between gap-4">
      <p className="text-sm md:text-base leading-tight"><span className="text-neutral-500">{plan.title} · </span><strong>{eur(monthly)}</strong> / mois<span className="hidden md:inline text-neutral-500 text-sm"> × {COMMITMENT_MONTHS} mois = {eur(monthly * COMMITMENT_MONTHS)}</span></p>
      <button className={`${btn} !w-auto !px-6 md:!px-10 !py-3`} onClick={onNext}>Continuer</button>
    </div>
  </motion.div>
);

const Bottom = () => (<><HowItWorks /><Logos /><Faq /></>);

export const Offre = (p) => (
  <section className="pb-24">
    <Title sub={SUB}>Votre abonnement vidéo</Title>
    <Proof />
    <Reassurance />
    <PlanCards {...p} />
    <Options {...p} />
    <Bottom />
    <TotalBar plan={p.plan} monthly={p.monthly} onNext={p.onNext} />
  </section>
);

// Version intégrée à la page des offres : le pack est déjà choisi et présenté plus haut, on ne garde que les options.
export const OffreEmbedded = ({ plan, qty, setQ, monthly, onNext }) => (
  <section className="pb-8">
    <Title sub={`Engagement de ${COMMITMENT_MONTHS} mois, puis mois par mois. Vous pouvez ajouter des options si besoin.`}>{`Pack ${plan.title}`}</Title>
    <Options qty={qty} setQ={setQ} />
    <div className="flex items-center justify-between gap-4 flex-wrap">
      <p className="text-sm md:text-base"><strong>{eur(monthly)}</strong> / mois <span className="text-neutral-500">× {COMMITMENT_MONTHS} mois = {eur(monthly * COMMITMENT_MONTHS)}</span></p>
      <button className={`${btn} !w-auto !px-10`} onClick={onNext}>Continuer</button>
    </div>
  </section>
);
