// Parcours client /commencer : offres, options et génération du contrat.
// Utilisé aussi par les fonctions serveur (contrat et prix reconstruits côté serveur).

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
        "Jorge Le Men, entrepreneur individuel (EI, micro-entreprise), exerçant sous le nom Lemen's Prod, SIRET 853 288 538 00020, 20 rue François Mitterrand, 77380 Combs-la-Ville, ci-après « le Prestataire » ;",
        `${client}, ci-après « le Client ».`,
        "Il a pour objet la réalisation par le Prestataire de prestations de production vidéo pour le Client, décrites à l'article 2.",
      ],
    },
    {
      title: "Article 2 · Offre et prestations",
      paragraphs: [
        `Le Client souscrit au pack ${plan.title}, qui comprend, chaque mois :`,
        ...plan.features.map((f) => `• ${f}`),
        slot ? `Le premier tournage est fixé le ${slotLabel(slot, plan.id)}. Il est confirmé par le paiement de la première mensualité.` : "Le premier tournage est fixé d'un commun accord.",
        opts.length ? `Options retenues : ${opts.join(" ; ")}.` : "Aucune option n'est retenue à la signature.",
      ],
    },
    {
      title: "Article 3 · Durée et engagement",
      paragraphs: [
        `Le contrat prend effet à la date de signature. Le Client s'engage fermement pour ${COMMITMENT_MONTHS} mois : les ${COMMITMENT_MONTHS} mensualités sont dues dans leur totalité.`,
        "Aucune résiliation anticipée n'est possible, sauf faute grave de l'autre partie non corrigée dans un délai de 15 jours après mise en demeure par e-mail.",
        "À l'issue des 3 mois, le contrat se poursuit mois par mois. Chaque partie peut y mettre fin avec un préavis de 30 jours, par e-mail.",
      ],
    },
    {
      title: "Article 4 · Prix et paiement",
      paragraphs: [
        `Le prix est de ${eur(monthly)} par mois, soit ${eur(monthly * COMMITMENT_MONTHS)} sur la période d'engagement. TVA non applicable, art. 293 B du CGI.`,
        "Le paiement est mensuel, par carte bancaire, via la plateforme Stripe. La première mensualité est prélevée à la signature, les suivantes chaque mois à la même date.",
        "En cas de retard de paiement, des pénalités sont dues au taux de trois fois le taux d'intérêt légal, ainsi qu'une indemnité forfaitaire de recouvrement de 40 €.",
      ],
    },
    {
      title: "Article 5 · Obligations des parties",
      paragraphs: [
        "Le Prestataire réalise le tournage, le montage et la livraison des vidéos sous 7 à 10 jours ouvrés après chaque tournage. Une série de retouches groupées est incluse.",
        "Le Client met à disposition le lieu, les personnes et les informations nécessaires, et répond aux demandes de validation dans des délais raisonnables.",
        "Les droits d'exploitation des vidéos livrées sont cédés au Client après paiement intégral des sommes dues.",
        "Le Client garantit avoir obtenu l'accord des personnes filmées (droit à l'image). Le Prestataire peut présenter les vidéos réalisées dans son portfolio, sauf opposition écrite du Client.",
      ],
    },
    {
      title: "Article 6 · Report, confidentialité, droit applicable",
      paragraphs: [
        "Un tournage reporté ou annulé par le Client moins de 48 heures avant la date prévue est considéré comme réalisé et reste dû.",
        "Les parties s'engagent à garder confidentielles les informations échangées dans le cadre du contrat.",
        "Le contrat est soumis au droit français. En cas de litige, et à défaut d'accord amiable, les tribunaux compétents selon les règles de droit commun seront saisis.",
        signature
          ? `Signé électroniquement le ${signature.at}. La signature électronique simple vaut signature au sens de l'article 1367 du Code civil.`
          : "Signature électronique simple : case « Lu et approuvé », signature manuscrite tracée, code reçu par e-mail, date, heure et adresse IP.",
      ],
    },
    {
      title: "Article 7 · Données personnelles",
      paragraphs: [
        "Le Prestataire, responsable du traitement, recueille l'identité, les coordonnées et les informations d'entreprise du Client ainsi que la signature, la date, l'heure et l'adresse IP, pour conclure et exécuter le contrat et en conserver la preuve.",
        "Ces données sont traitées pour le Prestataire par Cloudflare (hébergement), Resend (envoi des e-mails), Google (agenda du tournage) et Stripe (paiement), dont certains sont situés hors de l'Union européenne. Elles sont conservées pendant la durée du contrat, puis 5 ans.",
        "Le Client peut demander l'accès, la rectification ou l'effacement de ses données, ou s'opposer à leur traitement dans les cas prévus par la loi, par courrier à l'adresse indiquée à l'article 1. Il peut aussi saisir la CNIL.",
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

// Durée du tournage par pack, en minutes.
export const SHOOT_MINUTES = { presentation: 90, visibilite: 120, expertise: 180 };

// Règles des tournages : SEUL endroit à modifier. jours : 1 = lundi … 4 = jeudi ; pas : minutes entre deux débuts ;
// delai / horizon : en jours à partir d'aujourd'hui ;
// maxParMois : plafond de tournages (événements « Tournage Lemen's Prod… » de l'agenda).
export const SHOOT_RULES = { jours: [1, 2, 4], debut: "09:00", fin: "18:00", pas: 60, delai: 7, horizon: 60, maxParMois: 5 };

const heure = (min) => `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, "0")}` : ""}`;
const startMin = (s) => Number(s.start.slice(0, 2)) * 60 + Number(s.start.slice(3));
const jour = (s, opts) => new Date(`${s.day}T12:00`).toLocaleDateString("fr-FR", opts);
export const slotLabel = (s, planId) => `${jour(s, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}, de ${heure(startMin(s))} à ${heure(startMin(s) + SHOOT_MINUTES[planId])}`;
export const slotShort = (s) => `${jour(s, { day: "numeric", month: "short" })}, ${heure(startMin(s))}`;

export const SKIP_CHECKS = false;
