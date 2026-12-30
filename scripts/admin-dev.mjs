// Site en local (espace admin et parcours /commencer) : API (D1 simulé) sur 8790 + site Vite sur 5174 → http://localhost:5174/admin/
// Base locale : .dev-admin/admin.db (ignorée par git). Le code de connexion s'affiche aussi sur la page. Rien n'est envoyé.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../functions/api/admin/[[path]].js';
import { openDB } from './d1-local.mjs';
import { handle as contrat } from '../functions/_lib/sign.js';
import { onRequestPost as checkout } from '../functions/api/checkout.js';
import { onRequestGet as creneaux } from '../functions/api/agenda.js';
import { onRequestPost as reservation } from '../functions/api/reservation.js';
import { agendaSimule } from './agenda-simule.mjs';

const root = new URL('../', import.meta.url).pathname, dir = root + '.dev-admin';
mkdirSync(dir, { recursive: true });
const DB = openDB(process.env.ADMIN_DB || dir + '/admin.db');
await DB.prepare("INSERT OR IGNORE INTO admin_users (email, name) VALUES ('tito@exemple.test', 'Tito')").run();

// Reprend les fiches CRM de la V1 locale du portail (même colonnes), sans doublon.
const source = process.env.ADMIN_IMPORT_DB || `${homedir()}/lemensprod-organisation/portail/local.db`;
if (existsSync(source)) {
  const src = new DatabaseSync(source, { readOnly: true });
  const cols = 'notion_url, company, contact, email, phone, web, sector, source, stage, service, amount, action, next_followup, last_contact, shoot, delivery, testimonial, to_check, notes'.split(', ');
  try {
    for (const r of src.prepare(`SELECT ${cols} FROM prospects`).all()) await DB.prepare(`INSERT OR IGNORE INTO prospects (${cols}) VALUES (${cols.map(() => '?')})`).bind(...cols.map((c) => r[c])).run();
  } catch { /* pas de table prospects dans la source */ }
  src.close();
}

const simule = agendaSimule();
const env = { DB, DEV: true, agenda: simule.call, AGENDA_SECRET: simule.secret, sendCode: (mail, code) => console.log(`\n  Code pour ${mail} : ${code}\n`),
  sendMail: ({ to, subject }) => console.log(`\n  E-mail simulé pour ${to} : ${subject}\n`), CONTRACT_COPY_TO: 'tito@exemple.test' };
createServer(async (req, res) => {
  const chunks = []; let size = 0;
  for await (const c of req) { if ((size += c.length) > 600_000) return res.writeHead(413).end(); chunks.push(c) }
  const request = new Request(new URL(req.url, `http://${req.headers.host}`), { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined });
  const r = req.url.startsWith('/api/contrat/') ? await contrat(request, env) : req.url.startsWith('/api/agenda') ? await creneaux({ request, env }) : req.url.startsWith('/api/reservation') ? await reservation({ request, env }) : req.url.startsWith('/api/checkout') ? await checkout({ request, env }) : await onRequest({ env, request });
  res.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text());
}).listen(8790, '127.0.0.1');

console.log('Espace admin : http://localhost:5174/admin/   (compte local : tito@exemple.test)');
const vite = spawn(root + 'node_modules/.bin/vite', ['--port', '5174', '--strictPort', '--host', '127.0.0.1'], { cwd: root, stdio: 'inherit', env: { ...process.env, ADMIN_API: 'http://127.0.0.1:8790' } });
vite.on('exit', () => process.exit())
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { vite.kill(); process.exit() });
