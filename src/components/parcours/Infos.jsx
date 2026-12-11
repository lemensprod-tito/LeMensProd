// Blocs d'information de l'étape 1 : réassurance, preuves, déroulé, logos, questions.
import { useState } from "react";
import { motion } from "framer-motion";
import VimeoModal from "../common/VimeoModal";
import { staggerContainer, fadeInUp,  } from "../../config/animations";
import { LOGOS, LOCAL_PROOF } from "../../config/content";

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-7 h-7" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const REASSURANCE = [
  { icon: "M15.75 10.5l4.72-2.36a.75.75 0 011.03.67v6.38a.75.75 0 01-1.03.67l-4.72-2.36M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9A2.25 2.25 0 0013.5 5.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z", title: "Tournage pro chez vous", text: "Une image qualité cinéma, pas une vidéo au téléphone." },
  { icon: "M16.86 4.49l1.69-1.69a1.88 1.88 0 112.65 2.65L10.58 16.07a4.5 4.5 0 01-1.9 1.13l-3.18 1.05 1.05-3.18a4.5 4.5 0 011.13-1.9L16.86 4.49z", title: "Contrat signé en ligne", text: "Vous signez d'abord, puis vous payez. Rien à imprimer." },
  { icon: "M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75M6.75 10.5h10.5a1.5 1.5 0 011.5 1.5v7.5a1.5 1.5 0 01-1.5 1.5H6.75a1.5 1.5 0 01-1.5-1.5V12a1.5 1.5 0 011.5-1.5z", title: "Paiement mensuel sécurisé", text: "Par carte, sur la page de Stripe. Trois mensualités, puis mois par mois." },
];

export const Reassurance = () => (
  <motion.ul className="grid md:grid-cols-3 gap-4 md:gap-6 mb-10 md:mb-14" initial="hidden" animate="visible" variants={staggerContainer}>
    {REASSURANCE.map((r) => (
      <motion.li key={r.title} className="flex md:flex-col gap-4 items-start" variants={fadeInUp}>
        <span className="shrink-0 w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center text-neutral-900"><Icon d={r.icon} /></span>
        <span>
          <span className="block text-sm font-bold uppercase tracking-widest text-neutral-900 mb-1">{r.title}</span>
          <span className="block text-sm text-neutral-600">{r.text}</span>
        </span>
      </motion.li>
    ))}
  </motion.ul>
);

const Heading = ({ children, sub }) => (
  <motion.div className="mb-6 md:mb-8" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.5 }} variants={staggerContainer}>
    <motion.h2 className="font-light text-lg md:text-2xl uppercase tracking-[0.15em] md:tracking-[0.2em] text-neutral-900" variants={fadeInUp}>{children}</motion.h2>
    <motion.div className="h-[2px] bg-neutral-900 mt-3" variants={{ hidden: { width: 0 }, visible: { width: 64, transition: { duration: 0.8, ease: "circOut" } } }} />
    {sub && <motion.p className="mt-4 text-sm text-neutral-600 max-w-xl" variants={fadeInUp}>{sub}</motion.p>}
  </motion.div>
);

export const Proof = () => {
  const [active, setActive] = useState(null);
  return (
    <section className="mb-12 md:mb-16">
      <Heading sub="Des exemples de nos tournages, en format vertical. Regardez, puis choisissez votre abonnement.">Regardez ce que vous recevez</Heading>
      <motion.ul
        className="flex md:grid md:grid-cols-6 gap-3 md:gap-4 overflow-x-auto md:overflow-visible snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0 pb-2"
        initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={staggerContainer}
      >
        {LOCAL_PROOF.videos.map((v) => (
          <motion.li key={v.vimeoId} variants={fadeInUp} className="snap-start shrink-0 w-[42%] sm:w-[28%] md:w-auto min-w-0">
            <button type="button" onClick={() => setActive(v)} aria-label={`Regarder : ${v.title}`} className="group block w-full text-left">
              <span className="relative block overflow-hidden rounded-xl md:rounded-2xl shadow-sm">
                <img src={v.thumbnail} alt="" loading="lazy" className="w-full aspect-[9/16] object-cover transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 bg-black/10 group-hover:bg-black/30 transition-colors" />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="w-12 h-12 rounded-full bg-white/90 text-neutral-900 flex items-center justify-center shadow-lg transition-transform group-hover:scale-110">
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 ml-0.5" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                  </span>
                </span>
              </span>
              <span className="block mt-2 text-[0.6rem] uppercase tracking-widest text-neutral-400 font-bold">{v.category}</span>
              <span className="block text-xs text-neutral-800 leading-snug">{v.title}</span>
            </button>
          </motion.li>
        ))}
      </motion.ul>
      <VimeoModal isOpen={!!active} onClose={() => setActive(null)} videoId={active?.vimeoId} videoHash={active?.vimeoHash} vertical />
    </section>
  );
};

const STEPS = [
  ["Vous choisissez et signez", "L'offre, vos informations, puis la signature du contrat en ligne."],
  ["Vous réglez la première mensualité", "Par carte, sur la page sécurisée de Stripe."],
  ["Nous fixons le tournage", "Une date qui vous arrange, directement chez vous."],
  ["Vous recevez vos vidéos", "Montées et sous-titrées, avec une série de retouches incluse."],
];

export const HowItWorks = () => (
  <section className="mt-16 md:mt-24">
    <Heading>Comment ça se passe</Heading>
    <motion.ol className="grid md:grid-cols-4 gap-4 md:gap-6" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={staggerContainer}>
      {STEPS.map(([t, d], i) => (
        <motion.li key={t} className="bg-white rounded-2xl p-5 md:p-6 shadow-sm" variants={fadeInUp} whileHover={{ y: -4 }}>
          <span className="block text-4xl font-light text-neutral-300 mb-3">0{i + 1}</span>
          <span className="block text-sm font-bold text-neutral-900 mb-1">{t}</span>
          <span className="block text-sm text-neutral-600">{d}</span>
        </motion.li>
      ))}
    </motion.ol>
  </section>
);

export const Logos = () => (
  <section className="mt-16 md:mt-24">
    <Heading>Ils nous font confiance</Heading>
    <motion.ul className="flex flex-wrap items-center justify-center md:justify-start gap-x-10 gap-y-4" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={staggerContainer}>
      {LOGOS.map((l) => (
        <motion.li key={l.name} className="flex items-center justify-center w-24 md:w-32 h-12 md:h-14" variants={fadeInUp}>
          <img src={l.url} alt={l.name} loading="lazy" className={`max-w-full max-h-full object-contain grayscale opacity-70${l.invert ? " invert" : ""}`} style={{ transform: `scale(${l.scale || 1})` }} />
        </motion.li>
      ))}
    </motion.ul>
  </section>
);

const FAQ = [
  ["Combien de temps dure l'engagement ?", "3 mois fermes : les 3 mensualités sont dues. Ensuite, l'abonnement continue mois par mois, avec un préavis de 30 jours."],
  ["Quand est-ce que je paie ?", "Après la signature. Le paiement est mensuel, par carte, via Stripe. La première mensualité est réglée tout de suite."],
  ["Et si je veux des retouches ?", "Une série de retouches groupées est incluse."],
  ["À qui appartiennent les vidéos ?", "À vous : les droits d'exploitation vous sont cédés après paiement intégral."],
  ["Puis-je reporter un tournage ?", "Oui. Un report à moins de 48 heures de la date prévue est toutefois considéré comme réalisé."],
];

export const Faq = () => (
  <section className="mt-16 md:mt-24">
    <Heading>Questions fréquentes</Heading>
    <motion.div className="bg-white rounded-2xl md:rounded-[2rem] shadow-sm divide-y divide-neutral-200" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.8, ease: "easeOut" }}>
      {FAQ.map(([q, a]) => (
        <details key={q} className="group p-5 md:p-6">
          <summary className="flex items-center justify-between cursor-pointer list-none text-sm md:text-base font-medium text-neutral-900">
            {q}
            <span className="ml-4 text-xl font-light text-neutral-400 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
          </summary>
          <p className="mt-3 text-sm text-neutral-600 max-w-2xl">{a}</p>
        </details>
      ))}
    </motion.div>
  </section>
);
