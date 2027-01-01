// Agenda Google simulé : exécute le vrai script (google-agenda.gs) avec un faux CalendarApp, pour les tests et le local.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export function agendaSimule(secret = 'secret-test') {
  const events = [];
  const add = (title, start, end, { declined = false } = {}) => {
    const tags = {}, ev = { title, getTitle: () => title, getStartTime: () => new Date(start), getEndTime: () => new Date(end), getMyStatus: () => (declined ? 'NO' : 'OWNER'), getTag: (k) => tags[k] ?? null, setTag: (k, v) => { tags[k] = v; return ev } };
    events.push(ev);
    return ev;
  };
  const calendar = {
    getName: () => 'Simulé',
    getEvents: (a, b) => events.filter((e) => e.getStartTime() < b && e.getEndTime() > a),
    createEvent: (title, start, end) => add(title, start.getTime(), end.getTime()),
  };
  const ctx = vm.createContext({
    console,
    CalendarApp: { getDefaultCalendar: () => calendar, GuestStatus: { NO: 'NO' } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => secret }) },
    // Le faux fuseau est UTC : « 2027-01-11 09:00 » vaut 09:00Z.
    Utilities: { parseDate: (s) => new Date(s.replace(' ', 'T') + ':00Z'), formatDate: (d) => d.toISOString().slice(0, 10) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: {}, createTextOutput: (text) => ({ text, setMimeType() { return this } }) },
  });
  vm.runInContext(readFileSync(new URL('./google-agenda.gs', import.meta.url), 'utf8'), ctx);
  const call = async (payload) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(payload) } }).text);
  return { call, events, add, secret };
}
