// Simule D1 en local avec le SQLite intégré à Node (aucune dépendance). Sert aux tests et au serveur local.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

export function openDB(path = ':memory:') {
  const db = new DatabaseSync(path);
  for (const f of ['0001_admin.sql', '0002_contracts.sql', '0003_tournages.sql']) db.exec(readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8'));
  const d1 = {
    exec: (sql) => db.exec(sql),
    prepare(sql) {
      let args = [];
      const stmt = {
        bind(...a) { args = a; return stmt },
        async first() { return db.prepare(sql).all(...args)[0] ?? null },
        async all() { return { results: db.prepare(sql).all(...args) } },
        async run() { db.prepare(sql).run(...args); return { success: true } },
      };
      return stmt;
    },
  };
  return d1;
}
