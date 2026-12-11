// src/pages/Commencer.jsx
// Parcours client /commencer : offre → infos → contrat → signature → paiement.
// MAQUETTE : paiement, e-mail, IP et code sont simulés. Aucune donnée n'est envoyée.
import { useState } from "react";
import Contrat from "../components/parcours/Contrat";
import SignaturePad from "../components/parcours/SignaturePad";
import { PLANS, OPTIONS, LEGAL_FORMS, COMMITMENT_MONTHS, monthlyTotal, eur, isSiret, isEmail, isPhone } from "../config/parcours";

const STEPS = ["Offre", "Vos infos", "Contrat", "Signature", "Paiement"];
const DEMO_CODE = "123456";

const glass = "bg-white/[0.04] backdrop-blur-xl border border-white/10 rounded-2xl";
const btn = "w-full md:w-auto px-8 py-3.5 rounded-full bg-white text-neutral-900 font-semibold text-sm transition hover:bg-neutral-200 disabled:opacity-40 disabled:cursor-not-allowed";
const btnGhost = "px-6 py-3.5 rounded-full border border-white/20 text-white/80 text-sm hover:bg-white/10 transition";
const input = "w-full rounded-xl bg-white/[0.06] border border-white/10 px-4 py-3 text-base text-white placeholder-white/30 focus:outline-none focus:border-white/40";

const Field = ({ label, error, children }) => (
  <label className="block">
    <span className="block text-xs uppercase tracking-widest text-white/50 mb-1.5">{label}</span>
    {children}
    {error && <span className="block text-xs text-red-300 mt-1">{error}</span>}
  </label>
);

const Stepper = ({ step }) => (
  <ol className="flex items-center justify-between gap-1 mb-8" aria-label="Étapes">
    {STEPS.map((s, i) => (
      <li key={s} className="flex-1 text-center" aria-current={i === step ? "step" : undefined}>
        <div className={`h-1 rounded-full mb-2 ${i <= step ? "bg-white" : "bg-white/15"}`} />
        <span className={`text-[0.6rem] md:text-xs uppercase tracking-widest ${i === step ? "text-white" : "text-white/40"}`}>{s}</span>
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
    <div className="relative min-h-screen bg-[#0b0e11] text-white font-poppins overflow-x-hidden">
      {/* Grain + lueur « dark moody » */}
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(120,150,175,0.18),transparent_60%)]" />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 opacity-[0.07] mix-blend-overlay"
        style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")" }}
      />

      <div className="relative max-w-3xl mx-auto px-4 py-6 md:py-10">
        <header className="flex items-center justify-between mb-6">
          <a href="/" aria-label="Lemen's Prod, accueil"><img src="/img/Logo.webp" alt="Lemen's Prod" className="h-10 w-auto invert" /></a>
          <span className="text-[0.65rem] uppercase tracking-widest text-white/40">Paiement sécurisé par Stripe</span>
        </header>

        <p className="mb-6 rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-2.5 text-xs text-amber-100">
          Maquette de démonstration : paiement, e-mail, adresse IP et code sont simulés. Rien n'est envoyé ni enregistré.
        </p>

        {step < 5 && <Stepper step={step} />}

        {step === 0 && (
          <section>
            <h1 className="font-fraunces text-3xl md:text-4xl mb-2">Choisissez votre <em>abonnement</em></h1>
            <p className="text-white/60 text-sm mb-6">Engagement de {COMMITMENT_MONTHS} mois, puis mois par mois. Tournage pro sur place.</p>
            <div className="grid md:grid-cols-2 gap-4 mb-6" role="radiogroup" aria-label="Offre">
              {PLANS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={p.id === planId}
                  onClick={() => setPlanId(p.id)}
                  className={`${glass} text-left p-6 transition ${p.id === planId ? "ring-2 ring-white" : "hover:bg-white/[0.07]"}`}
                >
                  {p.badge && <span className="inline-block text-[0.6rem] uppercase tracking-widest bg-white text-neutral-900 rounded-full px-2.5 py-1 mb-3">{p.badge}</span>}
                  <h2 className="font-fraunces text-2xl">{p.title}</h2>
                  <p className="text-3xl font-semibold mt-1">{eur(p.price)}<span className="text-sm text-white/50 font-normal"> / mois</span></p>
                  <p className="text-white/60 text-sm mt-2 mb-4">{p.desc}</p>
                  <ul className="space-y-1.5 text-sm text-white/80">
                    {p.features.map((f) => <li key={f}>✓ {f}</li>)}
                  </ul>
                </button>
              ))}
            </div>

            <div className={`${glass} p-5 mb-6`}>
              <h2 className="text-xs uppercase tracking-widest text-white/50 mb-3">Options (par mois)</h2>
              {OPTIONS.map((o) => (
                <div key={o.id} className="flex items-center justify-between py-2">
                  <span className="text-sm">{o.label} <span className="text-white/50">+ {eur(o.price)}</span></span>
                  <span className="flex items-center gap-3">
                    <button type="button" aria-label={`Retirer : ${o.label}`} onClick={() => setQ(o.id, -1)} className="w-9 h-9 rounded-full border border-white/20 text-lg">−</button>
                    <span className="w-4 text-center" aria-live="polite">{qty[o.id]}</span>
                    <button type="button" aria-label={`Ajouter : ${o.label}`} onClick={() => setQ(o.id, 1)} className="w-9 h-9 rounded-full border border-white/20 text-lg">+</button>
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <p className="text-lg">Total : <strong>{eur(monthly)}</strong> / mois <span className="text-white/50 text-sm">× {COMMITMENT_MONTHS} mois = {eur(monthly * COMMITMENT_MONTHS)}</span></p>
              <button className={btn} onClick={() => go(1)}>Continuer</button>
            </div>
            <p className="text-xs text-white/40 mt-4">La vidéo de présentation à 450 € (sans engagement) se commande à part.</p>
          </section>
        )}

        {step === 1 && (
          <form onSubmit={submitInfos} noValidate>
            <h1 className="font-fraunces text-3xl mb-2">Vos <em>informations</em></h1>
            <p className="text-white/60 text-sm mb-6">Elles servent à rédiger votre contrat.</p>
            <div className={`${glass} p-5 md:p-6 grid md:grid-cols-2 gap-4 mb-6`}>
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
            </div>
            <div className="flex gap-3 justify-between">
              <button type="button" className={btnGhost} onClick={() => go(0)}>Retour</button>
              <button type="submit" className={btn}>Voir mon contrat</button>
            </div>
          </form>
        )}

        {step === 2 && (
          <section>
            <h1 className="font-fraunces text-3xl mb-2">Votre <em>contrat</em></h1>
            <p className="text-white/60 text-sm mb-6">Relisez-le. Vous le signez à l'étape suivante, puis vous payez.</p>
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
            <h1 className="font-fraunces text-3xl mb-2"><em>Signature</em></h1>
            <p className="text-white/60 text-sm mb-6">Trois gestes : cocher, signer, saisir le code reçu par e-mail.</p>
            <div className={`${glass} p-5 md:p-6 space-y-6 mb-6`}>
              <label className="flex items-start gap-3 text-sm cursor-pointer">
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 w-5 h-5 accent-white" />
                <span>Lu et approuvé. J'ai lu le contrat et j'accepte ses conditions, dont l'engagement de {COMMITMENT_MONTHS} mois.</span>
              </label>

              <div>
                <p className="text-xs uppercase tracking-widest text-white/50 mb-2">Votre signature</p>
                <SignaturePad onChange={setSigImage} />
              </div>

              <div>
                <p className="text-xs uppercase tracking-widest text-white/50 mb-2">Code de vérification</p>
                {!otpSent ? (
                  <button type="button" className={btnGhost} onClick={() => setOtpSent(true)}>Recevoir le code par e-mail</button>
                ) : (
                  <>
                    <p className="text-xs text-white/60 mb-2">Code envoyé à {data.email}. <span className="text-amber-200">Démo : le code est {DEMO_CODE}.</span></p>
                    <input className={`${input} max-w-[12rem] tracking-[0.4em] text-center`} inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} aria-label="Code à 6 chiffres" />
                    {otp.length === 6 && otp !== DEMO_CODE && <p className="text-xs text-red-300 mt-1">Code incorrect.</p>}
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
            <h1 className="font-fraunces text-3xl mb-2">Contrat <em>signé</em>. Dernière étape.</h1>
            <p className="text-white/60 text-sm mb-6">Le paiement se fait sur la page sécurisée de Stripe.</p>
            <div className={`${glass} p-6 mb-6`}>
              <p className="text-sm text-white/60">Abonnement {plan.title}</p>
              <p className="text-3xl font-semibold">{eur(monthly)} <span className="text-sm text-white/50 font-normal">/ mois</span></p>
              <p className="text-sm text-white/60 mt-2">{COMMITMENT_MONTHS} échéances, puis fin de l'abonnement ou reconduction selon le contrat. Première échéance aujourd'hui.</p>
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
            <p className="text-4xl mb-3">✓</p>
            <h1 className="font-fraunces text-3xl mb-3">Merci {data.name.split(" ")[0]}, c'est <em>confirmé</em></h1>
            <p className="text-white/70 text-sm mb-2">Le contrat signé va être envoyé à {data.email} et à Lemen's Prod. Nous vous contactons pour fixer la date du tournage.</p>
            <p className="text-xs text-amber-200">Maquette : aucun e-mail ni paiement réel.</p>
          </section>
        )}
      </div>
    </div>
  );
}
