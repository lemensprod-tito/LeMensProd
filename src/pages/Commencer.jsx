// src/pages/Commencer.jsx
// Parcours client /commencer : offre → infos → contrat → signature → paiement.
// MAQUETTE : paiement, e-mail, IP et code sont simulés. Aucune donnée n'est envoyée.
import { useState } from "react";
import Contrat from "../components/parcours/Contrat";
import Recap from "../components/parcours/Recap";
import { Reassurance, Proof, HowItWorks, Logos, Faq } from "../components/parcours/Infos";
import { motion } from "framer-motion";
import { staggerContainer, fadeInUp, widthReveal } from "../config/animations";
import SignaturePad from "../components/parcours/SignaturePad";
import { PLANS, OPTIONS, LEGAL_FORMS, COMMITMENT_MONTHS, monthlyTotal, eur, isSiret, isEmail, isPhone } from "../config/parcours";

const STEPS = ["Offre", "Vos infos", "Contrat", "Signature", "Paiement"];
const DEMO_CODE = "123456";

const glass = "bg-white rounded-2xl md:rounded-[2rem] shadow-sm";
const btn = "w-full md:w-auto px-10 py-4 rounded-xl md:rounded-2xl bg-neutral-900 text-white font-bold uppercase tracking-widest text-[0.65rem] md:text-xs transition hover:bg-neutral-700 active:scale-[0.98] disabled:opacity-30 disabled:cursor-not-allowed";
const btnGhost = "px-8 py-4 rounded-xl md:rounded-2xl border border-neutral-300 text-neutral-700 font-bold uppercase tracking-widest text-[0.65rem] md:text-xs active:scale-[0.98] hover:bg-neutral-200 transition";
const input = "w-full bg-transparent border-b border-neutral-300 py-3 text-neutral-900 placeholder-neutral-400 focus:border-black focus:outline-none transition-colors text-base";
const label = "block text-[0.65rem] md:text-xs text-neutral-500 uppercase tracking-widest font-bold";

const item = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5 } } };

const Field = ({ label: text, error, children }) => (
  <motion.label className="block" variants={item}>
    <span className={`${label} mb-1`}>{text}</span>
    {children}
    {error && <span className="block text-xs text-red-600 mt-1">{error}</span>}
  </motion.label>
);

const Title = ({ children, sub }) => (
  <motion.div className="mb-8 md:mb-10" initial="hidden" animate="visible" variants={staggerContainer}>
    <motion.h1 className="font-light text-2xl md:text-4xl uppercase tracking-[0.15em] md:tracking-[0.2em] text-neutral-900" variants={fadeInUp}>{children}</motion.h1>
    <motion.div className="h-[2px] bg-neutral-900 mt-4 md:mt-6" variants={widthReveal} />
    {sub && <motion.p className="mt-5 text-sm md:text-base text-neutral-600 max-w-xl" variants={fadeInUp}>{sub}</motion.p>}
  </motion.div>
);

const Stepper = ({ step }) => (
  <ol className="flex items-center justify-between gap-1 mb-8" aria-label="Étapes">
    {STEPS.map((s, i) => (
      <li key={s} className="flex-1 text-center" aria-current={i === step ? "step" : undefined}>
        <div className="h-1 rounded-full mb-2 bg-neutral-300 overflow-hidden"><motion.div className="h-full bg-neutral-900 origin-left" initial={false} animate={{ scaleX: i <= step ? 1 : 0 }} transition={{ duration: 0.6, ease: "circOut" }} /></div>
        <span className={`text-[0.6rem] md:text-xs uppercase tracking-widest ${i === step ? "text-neutral-900 font-bold" : "text-neutral-400"}`}>{s}</span>
      </li>
    ))}
  </ol>
);

const EMPTY = { name: "", role: "", company: "", legalForm: LEGAL_FORMS[0], siret: "", address: "", email: "", phone: "" };

const validate = (d) => {
  const e = {};
  if (!d.name.trim()) e.name = "Indiquez le nom du signataire.";
  if (!d.role.trim()) e.role = "Indiquez sa fonction.";
  if (!d.company.trim()) e.company = "Indiquez le nom de l'entreprise.";
  if (!isSiret(d.siret)) e.siret = "Le SIRET compte 14 chiffres.";
  if (!d.address.trim()) e.address = "Indiquez l'adresse complète.";
  if (!isEmail(d.email)) e.email = "Adresse e-mail invalide.";
  if (!isPhone(d.phone)) e.phone = "Numéro de téléphone invalide.";
  return e;
};

export default function Commencer() {
  const [step, setStep] = useState(0);
  const [planId, setPlanId] = useState("visibilite");
  const [qty, setQty] = useState({ short: 0, pub: 0 });
  const [data, setData] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [agreed, setAgreed] = useState(false);
  const [sigImage, setSigImage] = useState(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [signature, setSignature] = useState(null);
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(false);

  const plan = PLANS.find((p) => p.id === planId);
  const monthly = monthlyTotal(plan, qty);
  const go = (n) => { setStep(n); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const set = (k) => (e) => setData((d) => ({ ...d, [k]: e.target.value }));
  const setQ = (id, delta) => setQty((q) => ({ ...q, [id]: Math.min(5, Math.max(0, q[id] + delta)) }));

  const submitInfos = (e) => {
    e.preventDefault();
    const errs = validate(data);
    setErrors(errs);
    if (!Object.keys(errs).length) go(2);
  };

  const sign = () => {
    const at = new Date().toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "medium" });
    setSignature({ image: sigImage, at, ip: "relevée par le serveur (valeur simulée : 203.0.113.42)" });
    go(4);
  };

  const pay = () => {
    setPaying(true);
    setTimeout(() => { setPaying(false); setPaid(true); setStep(5); window.scrollTo({ top: 0 }); }, 1400);
  };

  const canSign = agreed && sigImage && otp === DEMO_CODE;

  return (
    <div className="min-h-screen bg-neutral-100 font-sans text-neutral-900 flex flex-col">
      <header className="flex items-center justify-between px-4 md:px-[2vw] py-5 md:py-6">
        <a href="/" aria-label="Lemen's Prod, accueil"><img src="/img/Logo.webp" alt="Lemen's Prod" className="h-12 md:h-14 w-auto" /></a>
        <span className="text-[0.65rem] md:text-xs font-bold uppercase tracking-widest text-neutral-600">Paiement sécurisé par Stripe</span>
      </header>

      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 md:px-8 pb-16">
        <p className="mb-8 rounded-xl border border-neutral-300 px-4 py-2.5 text-xs text-neutral-500">
          Maquette de démonstration : paiement, e-mail, adresse IP et code sont simulés. Rien n'est envoyé ni enregistré.
        </p>

        {step < 5 && <Stepper step={step} />}

        <div className={step < 5 ? "grid lg:grid-cols-[minmax(0,1fr)_19rem] gap-8 lg:gap-12 items-start" : ""}>
          {step < 5 && <div className="lg:order-last lg:sticky lg:top-6"><Recap plan={plan} qty={qty} monthly={monthly} /></div>}
          <motion.div key={step} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="min-w-0">

        {step === 0 && (
          <section>
            <Title sub={`Un tournage professionnel chez vous, puis des vidéos prêtes à publier chaque mois. Engagement de ${COMMITMENT_MONTHS} mois, puis mois par mois.`}>Votre abonnement vidéo</Title>
            <Reassurance />
            <div className="grid md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-4 mb-6" role="radiogroup" aria-label="Offre">
              {PLANS.map((p, i) => {
                const on = p.id === planId;
                return (
                  <motion.button
                    key={p.id}
                    type="button"
                    role="radio"
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + i * 0.15, duration: 0.8, ease: "easeOut" }}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.98 }}
                    aria-checked={on}
                    onClick={() => setPlanId(p.id)}
                    className={`relative text-left p-6 md:p-6 xl:p-7 rounded-2xl md:rounded-[2rem] transition ${on ? "bg-neutral-900 text-white shadow-2xl" : `${glass} hover:shadow-md`}`}
                  >
                    {p.badge && <span className="absolute top-0 left-6 -translate-y-1/2 bg-white text-neutral-900 whitespace-nowrap px-4 py-1.5 rounded-full text-[0.65rem] font-bold uppercase tracking-widest shadow-md">{p.badge}</span>}
                    <h2 className="text-2xl md:text-3xl font-light tracking-tight">{p.title}</h2>
                    <p className={`text-sm mt-1 mb-5 ${on ? "text-neutral-400" : "text-neutral-500"}`}>{p.desc}</p>
                    <p className="flex items-baseline gap-1 mb-6"><span className="text-4xl md:text-5xl font-light tracking-tight">{p.price}</span><span className="text-xl font-light">€</span><span className={`text-sm ml-1 ${on ? "text-neutral-400" : "text-neutral-500"}`}>/ mois</span></p>
                    <ul className="space-y-3">
                      {p.features.map((f) => (
                        <li key={f} className="flex items-start gap-3 text-sm">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5 shrink-0" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                          <span className={on ? "text-neutral-300" : "text-neutral-600"}>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.button>
                );
              })}
            </div>

            <div className={`${glass} p-5 mb-6`}>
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

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <p className="text-lg">Total : <strong>{eur(monthly)}</strong> / mois <span className="text-neutral-500 text-sm">× {COMMITMENT_MONTHS} mois = {eur(monthly * COMMITMENT_MONTHS)}</span></p>
              <button className={btn} onClick={() => go(1)}>Continuer</button>
            </div>
            <Proof />
            <HowItWorks />
            <Logos />
            <Faq />
          </section>
        )}

        {step === 1 && (
          <form onSubmit={submitInfos} noValidate>
            <Title sub="Elles servent à rédiger votre contrat.">Vos informations</Title>
            <motion.div className={`${glass} p-5 md:p-6 grid md:grid-cols-2 gap-x-8 gap-y-5 mb-6`} initial="hidden" animate="visible" variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.07, delayChildren: 0.3 } } }}>
              <Field label="Nom du signataire" error={errors.name}><input className={input} value={data.name} onChange={set("name")} autoComplete="name" /></Field>
              <Field label="Fonction" error={errors.role}><input className={input} value={data.role} onChange={set("role")} placeholder="Gérante, Dirigeant…" /></Field>
              <Field label="Entreprise" error={errors.company}><input className={input} value={data.company} onChange={set("company")} autoComplete="organization" /></Field>
              <Field label="Forme juridique">
                <select className={input} value={data.legalForm} onChange={set("legalForm")}>
                  {LEGAL_FORMS.map((f) => <option key={f} className="text-black">{f}</option>)}
                </select>
              </Field>
              <Field label="SIRET (14 chiffres)" error={errors.siret}><input className={input} inputMode="numeric" value={data.siret} onChange={set("siret")} /></Field>
              <Field label="Adresse de l'entreprise" error={errors.address}><input className={input} value={data.address} onChange={set("address")} autoComplete="street-address" /></Field>
              <Field label="E-mail" error={errors.email}><input className={input} type="email" value={data.email} onChange={set("email")} autoComplete="email" /></Field>
              <Field label="Téléphone" error={errors.phone}><input className={input} type="tel" value={data.phone} onChange={set("phone")} autoComplete="tel" /></Field>
            </motion.div>
            <div className="flex gap-3 justify-between">
              <button type="button" className={btnGhost} onClick={() => go(0)}>Retour</button>
              <button type="submit" className={btn}>Voir mon contrat</button>
            </div>
          </form>
        )}

        {step === 2 && (
          <section>
            <Title sub="Relisez-le. Vous le signez à l'étape suivante, puis vous payez.">Votre contrat</Title>
            <Contrat plan={plan} qty={qty} data={data} />
            <div className="flex flex-col-reverse md:flex-row gap-3 justify-between mt-6">
              <button className={btnGhost} onClick={() => go(1)}>Modifier mes infos</button>
              <div className="flex flex-col md:flex-row gap-3">
                <button className={btnGhost} onClick={() => window.print()}>Télécharger en PDF</button>
                <button className={btn} onClick={() => go(3)}>Passer à la signature</button>
              </div>
            </div>
          </section>
        )}

        {step === 3 && (
          <section>
            <Title sub="Trois gestes : cocher, signer, saisir le code reçu par e-mail.">Signature</Title>
            <div className={`${glass} p-5 md:p-6 space-y-6 mb-6`}>
              <label className="flex items-start gap-3 text-sm cursor-pointer">
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 w-5 h-5 accent-neutral-900" />
                <span>Lu et approuvé. J'ai lu le contrat et j'accepte ses conditions, dont l'engagement de {COMMITMENT_MONTHS} mois.</span>
              </label>

              <div>
                <p className={`${label} mb-2`}>Votre signature</p>
                <SignaturePad onChange={setSigImage} />
              </div>

              <div>
                <p className={`${label} mb-2`}>Code de vérification</p>
                {!otpSent ? (
                  <button type="button" className={btnGhost} onClick={() => setOtpSent(true)}>Recevoir le code par e-mail</button>
                ) : (
                  <>
                    <p className="text-xs text-neutral-600 mb-2">Code envoyé à {data.email}. <span className="text-neutral-900 font-semibold">Démo : le code est {DEMO_CODE}.</span></p>
                    <input className={`${input} max-w-[12rem] tracking-[0.4em] text-center`} inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} aria-label="Code à 6 chiffres" />
                    {otp.length === 6 && otp !== DEMO_CODE && <p className="text-xs text-red-600 mt-1">Code incorrect.</p>}
                  </>
                )}
              </div>
            </div>
            <div className="flex gap-3 justify-between">
              <button className={btnGhost} onClick={() => go(2)}>Relire le contrat</button>
              <button className={btn} disabled={!canSign} onClick={sign}>Signer le contrat</button>
            </div>
          </section>
        )}

        {step === 4 && signature && (
          <section>
            <Title sub="Le paiement se fait sur la page sécurisée de Stripe.">Contrat signé</Title>
            <div className={`${glass} p-6 mb-6`}>
              <p className="text-sm text-neutral-600">Abonnement {plan.title}</p>
              <p className="text-4xl font-light">{eur(monthly)} <span className="text-sm text-neutral-500 font-normal">/ mois</span></p>
              <p className="text-sm text-neutral-600 mt-2">{COMMITMENT_MONTHS} échéances, puis fin de l'abonnement ou reconduction selon le contrat. Première échéance aujourd'hui.</p>
            </div>
            <div className="flex flex-col md:flex-row gap-3 justify-between">
              <button className={btnGhost} onClick={() => window.print()}>Télécharger le contrat signé</button>
              <button className={btn} onClick={pay} disabled={paying}>{paying ? "Redirection vers Stripe…" : `Payer ${eur(monthly)} (simulé)`}</button>
            </div>
            <div className="mt-8"><Contrat plan={plan} qty={qty} data={data} signature={signature} /></div>
          </section>
        )}

        {step === 5 && paid && (
          <section className={`${glass} p-8 text-center`}>
            <motion.p className="text-5xl mb-3 text-neutral-900" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.2 }}>✓</motion.p>
            <h1 className="font-light text-2xl uppercase tracking-[0.15em] mb-4">Merci {data.name.split(" ")[0]}, c'est confirmé</h1>
            <p className="text-neutral-600 text-sm mb-2">Le contrat signé va être envoyé à {data.email} et à Lemen's Prod. Nous vous contactons pour fixer la date du tournage.</p>
            <p className="text-xs text-neutral-900 font-semibold">Maquette : aucun e-mail ni paiement réel.</p>
          </section>
        )}
          </motion.div>
        </div>
      </main>

      <footer className="bg-neutral-900 text-neutral-500 py-8 px-4 text-center text-xs">
        © 2026 Lemen's Prod · Paris, France
      </footer>
    </div>
  );
}
