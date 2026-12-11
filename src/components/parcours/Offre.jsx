// Étape 1 en trois présentations différentes (même contenu, même charte) : ?v via #v1 / #v2 / #v3.
import { motion, AnimatePresence } from "framer-motion";
import { PLANS, OPTIONS, COMMITMENT_MONTHS, eur } from "../../config/parcours";
import { LOCAL_PROOF } from "../../config/content";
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

const Bottom = ({ proof = true }) => (<>{proof && <Proof />}<HowItWorks /><Logos /><Faq /></>);

/* ───── Version 1 : liste claire, barre de total en bas ───── */
export const OffreV1 = (p) => (
  <section className="pb-24">
    <Title sub={SUB}>Votre abonnement vidéo</Title>
    <Reassurance />
    <PlanCards {...p} />
    <Options {...p} />
    <Bottom />
    <TotalBar plan={p.plan} monthly={p.monthly} onNext={p.onNext} />
  </section>
);

/* ───── Version 2 : grande ouverture avec les vidéos de tournage ───── */
const COLLAGE = [
  { i: 0, cls: "left-0 top-10 -rotate-6 z-10", d: 0.2 },
  { i: 1, cls: "left-[30%] top-0 z-20", d: 0.35 },
  { i: 3, cls: "right-0 top-14 rotate-6 z-10", d: 0.5 },
];
export const OffreV2 = (p) => (
  <section className="pb-24">
    <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center mb-12 md:mb-20">
      <div>
        <Title sub={SUB}>Votre abonnement vidéo</Title>
        <button className={btn} onClick={() => document.getElementById("offres")?.scrollIntoView({ behavior: "smooth" })}>Choisir mon offre</button>
      </div>
      <div className="relative h-[330px] md:h-[440px] mx-auto w-full max-w-[520px]" aria-hidden="true">
        {COLLAGE.map(({ i, cls, d }) => (
          <motion.img
            key={i} src={LOCAL_PROOF.videos[i].thumbnail} alt=""
            initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: [0, -8, 0] }}
            transition={{ opacity: { delay: d, duration: 0.8 }, y: { delay: d, duration: 5, repeat: Infinity, ease: "easeInOut" } }}
            className={`absolute w-[38%] aspect-[9/16] object-cover rounded-2xl shadow-2xl ${cls}`}
          />
        ))}
      </div>
    </div>
    <Reassurance />
    <PlanCards {...p} id="offres" />
    <Options {...p} />
    <Bottom proof={false} />
    <TotalBar plan={p.plan} monthly={p.monthly} onNext={p.onNext} />
  </section>
);

/* ───── Version 3 : onglets + détail de ce que contient l'abonnement ───── */
export const OffreV3 = ({ plan, planId, setPlanId, qty, setQ, monthly, onNext }) => (
  <section>
    <Title sub={SUB}>Votre abonnement vidéo</Title>
    <div role="tablist" aria-label="Offre" className="inline-flex flex-wrap gap-2 p-1.5 bg-white rounded-2xl shadow-sm mb-8">
      {PLANS.map((p) => {
        const on = p.id === planId;
        return (
          <button key={p.id} role="tab" aria-selected={on} onClick={() => setPlanId(p.id)} className={`relative px-5 md:px-8 py-3 rounded-xl text-left transition-colors ${on ? "text-white" : "text-neutral-600 hover:bg-neutral-100"}`}>
            {on && <motion.span layoutId="tab" className="absolute inset-0 bg-neutral-900 rounded-xl" transition={{ type: "spring", stiffness: 400, damping: 35 }} />}
            <span className="relative block text-sm font-bold uppercase tracking-widest">{p.title}</span>
            <span className="relative block text-xs opacity-70">{p.price} € / mois</span>
          </button>
        );
      })}
    </div>

    <div className="grid lg:grid-cols-[minmax(0,1fr)_24rem] gap-6 lg:gap-10 items-start mb-6">
      <AnimatePresence mode="wait">
        <motion.div key={planId} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }} className={`${glass} p-6 md:p-10`}>
          <p className={label}>Ce que contient l'abonnement</p>
          <h2 className="text-3xl md:text-4xl font-light tracking-tight mt-2">{plan.title}</h2>
          <p className="text-neutral-500 mt-1 mb-8">{plan.desc}</p>
          <ul className="space-y-5">
            {plan.features.map((f, i) => (
              <motion.li key={f} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.08 }} className="flex items-start gap-4">
                <span className="w-9 h-9 rounded-full bg-neutral-900 text-white flex items-center justify-center shrink-0"><Check className="w-4 h-4" /></span>
                <span className="text-base text-neutral-800 pt-1.5">{f}</span>
              </motion.li>
            ))}
          </ul>
        </motion.div>
      </AnimatePresence>

      <div className={`${glass} p-6 md:p-8 lg:sticky lg:top-6`}>
        <p className={label}>Votre mensualité</p>
        <p className="flex items-baseline gap-1 mt-2"><span className="text-5xl font-light tracking-tight">{monthly.toLocaleString("fr-FR")}</span><span className="text-2xl font-light">€</span><span className="text-sm text-neutral-500 ml-1">/ mois</span></p>
        <p className="text-sm text-neutral-500 mt-1">× {COMMITMENT_MONTHS} mois = {eur(monthly * COMMITMENT_MONTHS)}</p>
        <div className="my-6 pt-6 border-t border-neutral-200"><Options qty={qty} setQ={setQ} flat /></div>
        <button className={`${btn} !w-full`} onClick={onNext}>Continuer</button>
      </div>
    </div>
    <Reassurance />
    <Bottom />
  </section>
);
