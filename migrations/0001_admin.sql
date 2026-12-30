-- Base D1 de l'espace admin (CRM). À appliquer avec : npx wrangler d1 migrations apply <nom-de-la-base> --remote
-- Aucune donnée réelle ici : l'e-mail de l'admin s'ajoute à part (voir ADMIN.md).
CREATE TABLE IF NOT EXISTS admin_users (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS admin_codes (email TEXT PRIMARY KEY, hash TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL, attempts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS admin_sessions (hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES admin_users(id), expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS prospects (
  id INTEGER PRIMARY KEY, company TEXT NOT NULL, contact TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '', web TEXT NOT NULL DEFAULT '', sector TEXT NOT NULL DEFAULT '', source TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL DEFAULT 'À démarcher', service TEXT NOT NULL DEFAULT '', amount REAL,
  action TEXT NOT NULL DEFAULT '', next_followup TEXT NOT NULL DEFAULT '', last_contact TEXT NOT NULL DEFAULT '',
  shoot TEXT NOT NULL DEFAULT '', delivery TEXT NOT NULL DEFAULT '', testimonial TEXT NOT NULL DEFAULT 'Pas encore demandé',
  to_check INTEGER NOT NULL DEFAULT 0, notes TEXT NOT NULL DEFAULT '', notion_url TEXT UNIQUE);
