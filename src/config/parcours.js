// Parcours client /commencer : offres, options et génération du contrat.
// Maquette : aucune donnée n'est envoyée ni enregistrée.

export const PLANS = [
  {
    id: "presentation",
    title: "Présentation",
    price: 450,
    desc: "Une vidéo qui présente votre activité, chaque mois.",
    features: [
      "1 h 30 de tournage sur place",
      "1 vidéo de présentation de 45 à 60 s",
      "Sous-titres et musique libre de droits",
      "Chaque mois, vous pouvez remplacer la vidéo par un autre sujet (toujours une seule vidéo)",
    ],
  },
  {
    id: "visibilite",
    title: "Visibilité",
    price: 650,
    badge: "Le plus choisi",
    desc: "De quoi publier chaque semaine, sans y penser.",
    features: [
      "2 h de tournage sur place",
      "6 shorts sous-titrés",
      "Légendes et hashtags prêts à publier",
      "Calendrier de publication sur 4 semaines",
    ],
  },
  {
    id: "expertise",
    title: "Expertise",
    price: 990,
    desc: "Montrez votre savoir-faire et devenez la référence près de chez vous.",
    features: [
      "3 h de tournage sur place",
      "1 vidéo de présentation",
      "6 shorts d'expertise",
      "1 vidéo de démonstration",
      "Un appel de 30 min pour faire le point",
    ],
  },
];

export const OPTIONS = [
  { id: "short", label: "Short en plus", price: 60 },
  { id: "pub", label: "Version publicitaire d'une vidéo", price: 90 },
];

export const LEGAL_FORMS = ["SAS", "SASU", "SARL", "EURL", "Entreprise individuelle / micro-entreprise", "Association", "Autre"];
export const COMMITMENT_MONTHS = 3;

export const monthlyTotal = (plan, qty) =>
  plan.price + OPTIONS.reduce((s, o) => s + o.price * (qty[o.id] || 0), 0);

export const eur = (n) => `${n.toLocaleString("fr-FR")} €`;

export const isSiret = (v) => /^\d{14}$/.test(v.replace(/\s/g, ""));
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
export const isPhone = (v) => v.replace(/[\s.\-+()]/g, "").length >= 9 && /^[\d\s.\-+()]+$/.test(v);

// Les [crochets] sont des mentions légales à compléter par Lemen's Prod (rendues en surbrillance).
export function buildContract({ plan, qty, data, slot, signature }) {
  const monthly = monthlyTotal(plan, qty);
  const opts = OPTIONS.filter((o) => qty[o.id] > 0).map((o) => `${qty[o.id]} × ${o.label.toLowerCase()} (${eur(o.price)} par mois chacune)`);
  const client = `${data.company}, ${data.legalForm}, SIRET ${data.siret}, dont le siège est situé ${data.address}, représentée par ${data.name}, en qualité de ${data.role}`;
  return [
    {
      title: "Article 1 · Parties et objet",
      paragraphs: [
        "Le présent contrat est conclu entre :",
        "Lemen's Prod, [forme juridique], [SIRET], [adresse], représentée par [nom du représentant], ci-après « le Prestataire » ;",
        `${client}, ci-après « le Client ».`,
        "Il a pour objet la réalisation par le Prestataire de prestations de production vidéo pour le Client, décrites à l'article 2.",
      ],
    },
    {
      title: "Article 2 · Offre et prestations",
      paragraphs: [
        `Le Client souscrit au pack ${plan.title}, qui comprend, chaque mois :`,
        ...plan.features.map((f) => `• ${f}`),
        slot ? `Le premier tournage est fixé le ${slotLabel(slot)}. Il est confirmé par le paiement de la première mensualité.` : "Le premier tournage est fixé d'un commun accord.",
        opts.length ? `Options retenues : ${opts.join(" ; ")}.` : "Aucune option n'est retenue à la signature.",
      ],
    },
    {
      title: "Article 3 · Durée et engagement",
      paragraphs: [
        `Le contrat prend effet à la date de signature. Le Client s'engage fermement pour ${COMMITMENT_MONTHS} mois : les ${COMMITMENT_MONTHS} mensualités sont dues dans leur totalité.`,
        "Aucune résiliation anticipée n'est possible, sauf faute grave de l'autre partie non corrigée dans un délai de 15 jours après mise en demeure par e-mail.",
        "À l'issue des 3 mois, le contrat se poursuit mois par mois. Chaque partie peut y mettre fin avec un préavis de 30 jours, par e-mail. [à valider]",
      ],
    },
    {
      title: "Article 4 · Prix et paiement",
      paragraphs: [
        `Le prix est de ${eur(monthly)} par mois, soit ${eur(monthly * COMMITMENT_MONTHS)} sur la période d'engagement. [HT / TTC / TVA non applicable, art. 293 B du CGI : à préciser]`,
        "Le paiement est mensuel, par carte bancaire, via la plateforme Stripe. La première mensualité est prélevée à la signature, les suivantes chaque mois à la même date.",
        "En cas de retard de paiement, des pénalités sont dues au taux de [taux à fixer], ainsi qu'une indemnité forfaitaire de recouvrement de 40 €.",
      ],
    },
    {
      title: "Article 5 · Obligations des parties",
      paragraphs: [
        "Le Prestataire réalise le tournage, le montage et la livraison des vidéos sous [7 à 10] jours ouvrés après chaque tournage. Une série de retouches groupées est incluse.",
        "Le Client met à disposition le lieu, les personnes et les informations nécessaires, et répond aux demandes de validation dans des délais raisonnables.",
        "Les droits d'exploitation des vidéos livrées sont cédés au Client après paiement intégral des sommes dues.",
        "Le Client garantit avoir obtenu l'accord des personnes filmées (droit à l'image). Le Prestataire peut présenter les vidéos réalisées dans son portfolio, sauf opposition écrite du Client. [à valider]",
      ],
    },
    {
      title: "Article 6 · Report, confidentialité, droit applicable",
      paragraphs: [
        "Un tournage reporté ou annulé par le Client moins de 48 heures avant la date prévue est considéré comme réalisé et reste dû.",
        "Les parties s'engagent à garder confidentielles les informations échangées dans le cadre du contrat.",
        "Le contrat est soumis au droit français. En cas de litige, et à défaut d'accord amiable, le [tribunal compétent] sera seul compétent.",
        signature
          ? `Signé électroniquement le ${signature.at}. La signature électronique simple vaut signature au sens de l'article 1367 du Code civil.`
          : "Signature électronique simple : case « Lu et approuvé », signature manuscrite tracée, code reçu par e-mail, date, heure et adresse IP.",
      ],
    },
  ];
}

// Les 3 vidéos mises en avant en haut de la page (l'ordre est l'ordre d'affichage, celle du milieu ressort).
export const SHOWCASE = [
  { vimeoId: "1249788912", thumbnail: "/img/local/1249788912.jpg", kicker: "Présentation d'établissement", title: "Présentation de machine", client: "On Air Fitness", logo: "On Air" },
  { vimeoId: "1249788946", thumbnail: "/img/local/1249788946.jpg", kicker: "Présentation d'établissement", title: "Vidéo présentation agent immobilier" },
  { vimeoId: "1249788779", thumbnail: "/img/local/1249788779.jpg", kicker: "Interview", title: "Interview face caméra" },
];

// ───── Calendrier du tournage (MAQUETTE : disponibilités simulées) ─────
// En vrai, les créneaux viendront de Google Agenda (libre/occupé) via une fonction côté serveur.
export const SHOOT_MINUTES = { presentation: 90, visibilite: 120, expertise: 180 };
const START_TIMES = ["09:00", "11:00", "14:00", "16:00"];
export const LEAD_DAYS = 5; // délai minimum avant le premier tournage (hypothèse, à régler)
export const MAX_DAYS = 90;

const pad = (n) => String(n).padStart(2, "0");
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addMin = (hhmm, min) => { const [h, m] = hhmm.split(":").map(Number); const t = h * 60 + m + min; return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`; };
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// Créneaux d'une journée pour un pack : fin avant 19 h, un tiers environ simulé comme « complet ».
export function slotsFor(planId, iso) {
  const d = new Date(`${iso}T12:00`);
  if (d.getDay() === 0 || d.getDay() === 6) return [];
  return START_TIMES
    .map((start) => ({ iso, start, end: addMin(start, SHOOT_MINUTES[planId]) }))
    .filter((s) => s.end <= "19:00")
    .map((s) => ({ ...s, free: hash(`${iso}${s.start}`) % 3 !== 0 }));
}
export const isDayAvailable = (planId, iso) => slotsFor(planId, iso).some((s) => s.free);

export const fmtDay = (iso) => new Date(`${iso}T12:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const fmtTime = (t) => t.replace(":", " h ");
export const slotLabel = (s) => !s.iso ? "[date et heure réservées sur Calendly : reprises automatiquement par le serveur]" : `${fmtDay(s.iso)}, de ${fmtTime(s.start)} à ${fmtTime(s.end)}`;
export const slotShort = (s) => !s.iso ? "Réservé" : `${new Date(`${s.iso}T12:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}, ${fmtTime(s.start)}`;

// TEMPORAIRE (mise au point) : true = on passe toutes les étapes sans rien remplir. Remettre false avant mise en ligne.
export const SKIP_CHECKS = true;

// Page de réservation Calendly du tournage. À REMPLACER par le type de rendez-vous « Tournage » (1 h 30 / 2 h / 3 h) une fois créé.
export const CALENDLY_SHOOT_URL = "https://calendly.com/lemensprod/45min";
