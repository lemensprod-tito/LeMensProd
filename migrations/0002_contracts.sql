-- Signature des contrats du parcours. Indépendant de 0001 (espace admin).
CREATE TABLE IF NOT EXISTS sign_codes (email TEXT PRIMARY KEY, hash TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL, attempts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sign_sends (email TEXT NOT NULL, ip TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS contracts (
  id INTEGER PRIMARY KEY, email TEXT NOT NULL, plan TEXT NOT NULL, qty TEXT NOT NULL, monthly INTEGER NOT NULL,
  data TEXT NOT NULL, text TEXT NOT NULL, signature TEXT NOT NULL, signed_at INTEGER NOT NULL, ip TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS contracts_email_plan ON contracts (email, plan);
