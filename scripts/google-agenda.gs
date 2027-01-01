// Lemen's Prod : agenda des tournages. À coller dans script.google.com (compte Google qui tient l'agenda).
// Répond uniquement au site, avec un secret partagé. Ne renvoie jamais le détail d'un rendez-vous :
// seulement les créneaux libres, et crée l'événement d'un tournage payé.
const FUSEAU = 'Europe/Paris';

// À lancer une fois : demande l'autorisation d'accès à l'agenda et affiche le secret à copier dans Cloudflare.
function installer() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SECRET')) p.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  CalendarApp.getDefaultCalendar().getName();
  Logger.log('AGENDA_SECRET : ' + p.getProperty('SECRET'));
}

function doPost(e) {
  let out;
  try {
    const b = JSON.parse(e.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || b.secret !== secret) out = { erreur: 'refusé' };
    else if (b.action === 'libres') out = { creneaux: libres(b.regles, b.minutes) };
    else if (b.action === 'creer') out = creer(b);
    else out = { erreur: 'action inconnue' };
  } catch (err) {
    console.error(err);
    out = { erreur: 'erreur du script' };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

const instant = (jour, heure) => Utilities.parseDate(jour + ' ' + heure, FUSEAU, 'yyyy-MM-dd HH:mm');
const minutesDe = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

// Périodes prises (tout événement de l'agenda principal, sauf les invitations refusées).
const occupations = (debut, fin) => CalendarApp.getDefaultCalendar().getEvents(debut, fin)
  .filter((ev) => ev.getMyStatus() !== CalendarApp.GuestStatus.NO)
  .map((ev) => [ev.getStartTime().getTime(), ev.getEndTime().getTime()]);
const chevauche = (prises, debut, fin) => prises.some(([a, b]) => a < fin && b > debut);
const moisDe = (date) => Utilities.formatDate(date, FUSEAU, 'yyyy-MM-dd').slice(0, 7);

// Tournages par mois ('2027-01' → 3) : les événements dont le titre commence par « Tournage Lemen's Prod ».
function tournages(premierMois, dernierMois) {
  const [a, m] = dernierMois.split('-').map(Number);
  const fin = new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10);
  const parMois = {};
  CalendarApp.getDefaultCalendar().getEvents(instant(premierMois + '-01', '00:00'), instant(fin, '23:59'))
    .filter((ev) => /^\s*tournage lemen['’]s prod/i.test(ev.getTitle()) && ev.getMyStatus() !== CalendarApp.GuestStatus.NO)
    .forEach((ev) => { const mois = moisDe(ev.getStartTime()); parMois[mois] = (parMois[mois] || 0) + 1; });
  return parMois;
}

// regles : { jours: [1,2,4], debut: '09:00', fin: '18:00', pas: 60, delai: 7, horizon: 60, maxParMois: 5 } (envoyées par le site).
function libres(regles, minutes) {
  const [a, m, j] = Utilities.formatDate(new Date(), FUSEAU, 'yyyy-MM-dd').split('-').map(Number);
  const jours = [];
  for (let i = regles.delai; i <= regles.horizon; i++) {
    const d = new Date(Date.UTC(a, m - 1, j + i));
    if (regles.jours.indexOf(d.getUTCDay()) >= 0) jours.push(d.toISOString().slice(0, 10));
  }
  if (!jours.length) return [];
  const prises = occupations(instant(jours[0], '00:00'), instant(jours[jours.length - 1], '23:59'));
  const faits = tournages(jours[0].slice(0, 7), jours[jours.length - 1].slice(0, 7));
  const out = [];
  jours.filter((day) => (faits[day.slice(0, 7)] || 0) < regles.maxParMois).forEach((day) => {
    for (let t = minutesDe(regles.debut); t + minutes <= minutesDe(regles.fin); t += regles.pas) {
      const debut = instant(day, hhmm(t)).getTime();
      if (!chevauche(prises, debut, debut + minutes * 60000)) out.push({ day: day, start: hhmm(t) });
    }
  });
  return out;
}

function creer(b) {
  const verrou = LockService.getScriptLock();
  verrou.waitLock(20000);
  try {
    const agenda = CalendarApp.getDefaultCalendar();
    const debut = instant(b.day, b.start);
    const fin = new Date(debut.getTime() + b.minutes * 60000);
    // Déjà créé pour ce contrat : on ne le crée pas deux fois.
    if (agenda.getEvents(debut, fin).some((ev) => ev.getTag('contrat') === String(b.ref))) return { cree: true };
    if (chevauche(occupations(debut, fin), debut.getTime(), fin.getTime())) return { pris: true };
    const mois = b.day.slice(0, 7);
    if ((tournages(mois, mois)[mois] || 0) >= b.maxParMois) return { pris: true };
    agenda.createEvent(b.title, debut, fin, { description: b.description, location: b.location }).setTag('contrat', String(b.ref));
    return { cree: true };
  } finally {
    verrou.releaseLock();
  }
}
