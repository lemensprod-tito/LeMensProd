// Blocs d'information de l'étape 1 : réassurance, preuves, déroulé, logos, questions.
import { useState } from "react";
import { motion } from "framer-motion";
import VimeoModal from "../common/VimeoModal";
import { staggerContainer, fadeInUp,  } from "../../config/animations";
import { LOGOS } from "../../config/content";
import { SHOWCASE } from "../../config/parcours";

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

// Carte vidéo : même rendu que « Ce que ça donne » sur le site. En plus : noir et blanc tant que le curseur
// n'est pas dessus, couleur au survol (uniquement sur les écrans avec souris : sur téléphone, toujours en couleur).
// 3 variantes de l'état « au repos » (la couleur complète revient au survol).
const FILTERS = {
  1: { name: "Couleurs adoucies", img: "[@media(hover:hover)]:saturate-[0.35] [@media(hover:hover)]:brightness-[1.06] [@media(hover:hover)]:group-hover:saturate-100 [@media(hover:hover)]:group-hover:brightness-100", veil: false },
  2: { name: "Voile blanc léger", img: "[@media(hover:hover)]:saturate-[0.6] [@media(hover:hover)]:group-hover:saturate-100", veil: true },
  3: { name: "Teinte douce", img: "[@media(hover:hover)]:sepia-[0.35] [@media(hover:hover)]:saturate-[0.6] [@media(hover:hover)]:brightness-[1.05] [@media(hover:hover)]:contrast-[0.95] [@media(hover:hover)]:group-hover:sepia-0 [@media(hover:hover)]:group-hover:saturate-100 [@media(hover:hover)]:group-hover:brightness-100 [@media(hover:hover)]:group-hover:contrast-100", veil: false },
};

const VideoCard = ({ video, index, onOpen, filter }) => {
  const logo = LOGOS.find((l) => l.name === video.logo);
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      aria-label={`Voir la vidéo ${video.title}`}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: 0.1 * index, duration: 0.8, ease: "easeOut" }}
      className="group relative text-left rounded-2xl md:rounded-[2rem] overflow-hidden bg-neutral-900 cursor-pointer aspect-[9/16] shrink-0 snap-center w-[62%] sm:w-[16rem] max-w-full"
    >
      <img
        src={video.thumbnail}
        alt={video.title}
        loading="lazy"
        className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 group-hover:scale-105 ${filter.img}`}
      />
      {filter.veil && <span className="absolute inset-0 hidden [@media(hover:hover)]:block bg-white/40 transition-opacity duration-500 group-hover:opacity-0" />}
      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-white/90 text-neutral-900 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-300">
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 ml-0.5" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>
        </span>
      </span>
      <span className="absolute bottom-0 left-0 right-0 p-4 md:p-6 flex flex-col gap-1 text-white">
        <span className="text-base md:text-xl font-light tracking-tight">{video.title}</span>
        {video.client ? (
          <span className="flex items-center gap-2 text-xs md:text-sm text-neutral-300">
            {logo && <img src={logo.url} alt="" className="h-4 w-auto object-contain brightness-0 invert" />}
            {video.client}
          </span>
        ) : (
          <span className="text-xs md:text-sm text-neutral-300 leading-snug">{video.kicker}</span>
        )}
      </span>
    </motion.button>
  );
};

export const Proof = () => {
  const [active, setActive] = useState(null);
  const [f, setF] = useState(1);
  return (
    <section className="mb-12 md:mb-16 bg-white rounded-2xl md:rounded-[2rem] shadow-sm py-12 md:py-20 px-4">
      <motion.div className="flex flex-col items-center text-center mb-8 md:mb-12" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.5 }} variants={staggerContainer}>
        <motion.h2 className="font-light text-xl md:text-3xl uppercase tracking-[0.15em] md:tracking-[0.2em] text-neutral-900" variants={fadeInUp}>Ce que ça donne</motion.h2>
        <motion.div className="h-[2px] bg-neutral-900 mt-4" variants={{ hidden: { width: 0 }, visible: { width: 64, transition: { duration: 1 } } }} />
        <motion.p className="mt-5 max-w-xl text-sm md:text-base text-neutral-600 leading-relaxed" variants={fadeInUp}>
          Du tournage sur place à la vidéo prête à publier : voici ce que nos clients reçoivent.
        </motion.p>
      </motion.div>
      <div className="flex items-center justify-center gap-2 mb-6 text-xs text-neutral-500">
        <span className="uppercase tracking-widest font-bold">Aperçu · filtre</span>
        {[1, 2, 3].map((n) => (
          <button key={n} type="button" onClick={() => setF(n)} className={`px-3 h-8 rounded-full font-bold ${f === n ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"}`}>{n}</button>
        ))}
        <span className="hidden sm:inline">{FILTERS[f].name}</span>
      </div>
      <div className="flex gap-4 md:gap-6 items-start overflow-x-auto md:overflow-visible md:flex-wrap md:justify-center snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-4 px-[19%] sm:px-4 sm:mx-0 sm:justify-center sm:flex-wrap pb-2">
        {SHOWCASE.map((v, i) => (
          <VideoCard key={v.vimeoId} video={v} index={i} onOpen={() => setActive(v)} filter={FILTERS[f]} />
        ))}
      </div>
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
