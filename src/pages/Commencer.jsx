// src/pages/Commencer.jsx
// Parcours client /commencer : offre → infos → contrat → signature → paiement.
// Le code, le contrat et le paiement passent par les fonctions serveur (functions/api/).
import { useEffect, useRef, useState } from "react";
import Contrat from "../components/parcours/Contrat";
import { Offre, OffreEmbedded } from "../components/parcours/Offre";
import { Title, glass, btn, label } from "../components/parcours/ui";
import Recap from "../components/parcours/Recap";
import { motion } from "framer-motion";
import DatePicker from "../components/parcours/DatePicker";
import SignaturePad from "../components/parcours/SignaturePad";
import { PLANS, OPTIONS, LEGAL_FORMS, COMMITMENT_MONTHS, monthlyTotal, eur, SKIP_CHECKS, slotLabel, isSiret, isEmail, isPhone } from "../config/parcours";

const STEPS = ["Offre", "Vos infos", "Date", "Contrat", "Signature", "Paiement"];

const btnGhost = "px-8 py-4 rounded-xl md:rounded-2xl border border-neutral-300 text-neutral-700 font-bold uppercase tracking-widest text-[0.65rem] md:text-xs active:scale-[0.98] hover:bg-neutral-200 transition";
const input = "w-full bg-transparent border-b border-neutral-300 py-3 text-neutral-900 placeholder-neutral-400 focus:border-black focus:outline-none transition-colors text-base";

const post = async (url, body) => {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const out = await res?.json().catch(() => null);
  if (!res?.ok || !out) throw new Error(out?.error || "Le serveur ne répond pas. Réessayez ou contactez-nous.");
  return out;
};

const item = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5 } } };

const Field = ({ label: text, error, children }) => (
  <motion.label className="block" variants={item}>
    <span className={`${label} mb-1`}>{text}</span>
    {children}
    {error && <span className="block text-xs text-red-600 mt-1">{error}</span>}
  </motion.label>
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

export default function Commencer({ embedded = false, initialPlanId = "visibilite" }) {
  const [step, setStep] = useState(0);
  const [planId, setPlanId] = useState(initialPlanId);
  const [qty, setQty] = useState({ short: 0, pub: 0 });
  const [data, setData] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [agreed, setAgreed] = useState(false);
  const [sigImage, setSigImage] = useState(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [devCode, setDevCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [signature, setSignature] = useState(null);
  const [paid, setPaid] = useState(false);
  const [booking, setBooking] = useState(null);
  const [slot, setSlot] = useState(null);

  useEffect(() => { if (embedded) root.current?.scrollIntoView({ behavior: "smooth" }); }, [embedded]);

  useEffect(() => { // retour de la page de paiement Stripe
    const q = new URLSearchParams(location.search);
    if (q.get("paiement") !== "ok") return;
    setPaid(true); setStep(6);
    // Le serveur vérifie le paiement chez Stripe puis inscrit le tournage dans l'agenda.
    post("/api/reservation", { session_id: q.get("session_id") }).then(setBooking, () => setBooking({ reserve: false }));
  }, []);

  const plan = PLANS.find((p) => p.id === planId);
  const monthly = monthlyTotal(plan, qty);
  const root = useRef(null);
  const go = (n) => { setError(""); setStep(n); if (embedded) root.current?.scrollIntoView({ behavior: "smooth" }); else window.scrollTo({ top: 0, behavior: "smooth" }); };
  const set = (k) => (e) => { if (k === "email") { setOtpSent(false); setOtp(""); setDevCode(""); } setData((d) => ({ ...d, [k]: e.target.value })); };
  const setQ = (id, delta) => setQty((q) => ({ ...q, [id]: Math.min(5, Math.max(0, q[id] + delta)) }));

  const offre = { plan, planId, setPlanId, qty, setQ, monthly, onNext: () => go(1) };

  const submitInfos = (e) => {
    e.preventDefault();
    const errs = validate(data);
    setErrors(errs);
    if (SKIP_CHECKS || !Object.keys(errs).length) go(2);
  };

  const attempt = async (fn) => {
    setBusy(true); setError("");
    try { await fn(); } catch (e) { setError(e.message); }
    setBusy(false);
  };

  const sendCode = () => attempt(async () => {
    const r = await post("/api/contrat/code", { email: data.email });
    setOtpSent(true); setOtp(""); setDevCode(r.dev_code || "");
  });

  const sign = () => attempt(async () => {
    const r = await post("/api/contrat/signer", { planId, qty, data, slot, agreed, image: sigImage, code: otp });
    setSignature({ ...r, image: sigImage });
    setOtpSent(false); setOtp("");
    go(5);
  });

  // Le serveur crée la session Stripe (contrat signé exigé), puis on redirige vers la page de paiement Stripe.
  const pay = () => attempt(async () => {
    const { url } = await post("/api/checkout", { planId, email: data.email });
    window.location.href = url;
  });

  const canSign = !busy && agreed && sigImage && otp.length === 6;
  const alert = error && <p role="alert" className="text-sm text-red-600 mb-4">{error}</p>;

  return (
    <div ref={root} id={embedded ? "commencer" : undefined} className={`bg-neutral-100 font-sans text-neutral-900 flex flex-col ${embedded ? "scroll-mt-4" : "min-h-screen"}`}>
      {!embedded && (
      <header className="flex items-center justify-between px-4 md:px-[2vw] py-5 md:py-6">
        <a href="/" aria-label="Lemen's Prod, accueil"><img src="/img/Logo.webp" alt="Lemen's Prod" className="h-12 md:h-14 w-auto" /></a>
        <span className="text-[0.65rem] md:text-xs font-bold uppercase tracking-widest text-neutral-600">Paiement sécurisé par Stripe</span>
      </header>
      )}

      <main className={`flex-1 w-full max-w-[1400px] mx-auto px-4 md:px-8 ${embedded ? "pt-10 pb-16" : "pb-16"}`}>
        {step < 6 && <Stepper step={step} />}

        <div className={step >= 1 && step < 6 ? "grid lg:grid-cols-[minmax(0,1fr)_19rem] gap-8 lg:gap-12 items-start" : ""}>
          {step >= 1 && step < 6 && <div className="lg:order-last lg:sticky lg:top-6"><Recap plan={plan} qty={qty} monthly={monthly} slot={slot} /></div>}
          <motion.div key={step} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="min-w-0">

        {step === 0 && (embedded ? <OffreEmbedded {...offre} /> : <Offre {...offre} />)}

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
            <p className="text-xs text-neutral-500">Vos informations servent à préparer et signer votre contrat. Détails et droits : article 7 du contrat.</p>
            <div className="flex gap-3 justify-between">
              <button type="button" className={btnGhost} onClick={() => go(0)}>Retour</button>
              <button type="submit" className={btn}>Voir mon contrat</button>
            </div>
          </form>
        )}

        {step === 2 && (
          <section>
            <Title sub="Choisissez la date de votre tournage. Elle est confirmée au paiement de la première mensualité.">Date du tournage</Title>
            <DatePicker plan={plan} slot={slot} setSlot={setSlot} onBack={() => go(1)} onNext={() => go(3)} />
          </section>
        )}

        {step === 3 && (
          <section>
            <Title sub="Relisez-le. Vous le signez à l'étape suivante, puis vous payez.">Votre contrat</Title>
            <Contrat plan={plan} qty={qty} data={data} slot={slot} />
            <div className="flex flex-col-reverse md:flex-row gap-3 justify-between mt-6">
              <button className={btnGhost} onClick={() => go(2)}>Modifier la date</button>
              <div className="flex flex-col md:flex-row gap-3">
                <button className={btnGhost} onClick={() => window.print()}>Télécharger en PDF</button>
                <button className={btn} onClick={() => go(4)}>Passer à la signature</button>
              </div>
            </div>
          </section>
        )}

        {step === 4 && (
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
                  <button type="button" className={btnGhost} disabled={busy} onClick={sendCode}>Recevoir le code par e-mail</button>
                ) : (
                  <>
                    <p className="text-xs text-neutral-600 mb-2">Code envoyé à {data.email}. Il expire dans 10 minutes.{devCode && <span className="text-neutral-900 font-semibold"> Code de test local : {devCode}.</span>}</p>
                    <input className={`${input} max-w-[12rem] tracking-[0.4em] text-center`} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} aria-label="Code à 6 chiffres" />
                    <button type="button" className="block mt-2 text-xs text-neutral-500 underline hover:text-neutral-900" disabled={busy} onClick={sendCode}>Renvoyer un code</button>
                  </>
                )}
              </div>
            </div>
            {alert}
            <div className="flex gap-3 justify-between">
              <button className={btnGhost} onClick={() => { setSigImage(null); go(3); }}>Relire le contrat</button>
              <button className={btn} disabled={!canSign} onClick={sign}>Signer le contrat</button>
            </div>
          </section>
        )}

        {step === 5 && signature && (
          <section>
            <Title sub="Le paiement se fait sur la page sécurisée de Stripe.">Contrat signé</Title>
            <div className={`${glass} p-6 mb-6`}>
              <p className="text-sm text-neutral-600">Abonnement {plan.title}</p>
              <p className="text-4xl font-light">{eur(monthly)} <span className="text-sm text-neutral-500 font-normal">/ mois</span></p>
              <p className="text-sm text-neutral-600 mt-2">{COMMITMENT_MONTHS} échéances, puis fin de l'abonnement ou reconduction selon le contrat. Première échéance aujourd'hui.</p>
            </div>
            <p className="text-sm text-neutral-600 mb-4">{signature.mailed ? `La copie du contrat signé a été envoyée à ${data.email}.` : "La copie n'a pas pu être envoyée par e-mail : téléchargez le contrat ci-dessous."}</p>
            {alert}
            {error && <button type="button" className="block text-sm underline mb-4" onClick={() => { setSignature(null); setSigImage(null); go(2); }}>Choisir une autre date (une nouvelle signature sera demandée)</button>}
            <div className="flex flex-col md:flex-row gap-3 justify-between">
              <button className={btnGhost} onClick={() => window.print()}>Télécharger le contrat signé</button>
              <button className={btn} onClick={pay} disabled={busy}>{busy ? "Redirection vers Stripe…" : `Payer ${eur(monthly)}`}</button>
            </div>
            <div className="mt-8"><Contrat plan={plan} qty={qty} data={data} slot={slot} signature={signature} /></div>
          </section>
        )}

        {step === 6 && paid && (
          <section className={`${glass} p-8 text-center`}>
            <motion.p className="text-5xl mb-3 text-neutral-900" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.2 }}>✓</motion.p>
            <h1 className="font-light text-2xl uppercase tracking-[0.15em] mb-4">Merci</h1>
            <p className="text-neutral-600 text-sm" role="status">
              {!booking ? "Vérification de votre paiement…"
                : booking.reserve ? `Votre paiement est confirmé. Nous vous retrouvons le ${slotLabel(booking.slot, booking.planId)}.`
                : "Nous vérifions votre réservation et vous contactons pour confirmer la date du tournage."}
            </p>
          </section>
        )}
          </motion.div>
        </div>
      </main>

      {!embedded && (<footer className="bg-neutral-900 text-neutral-500 py-8 px-4 text-center text-xs">
        © 2026 Lemen's Prod · Paris, France
      </footer>)}
    </div>
  );
}
