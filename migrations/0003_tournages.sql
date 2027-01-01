-- Créneau de tournage choisi à la signature. status : '' (pas encore payé), 'reserve' (dans l'agenda), 'a_fixer'.
CREATE TABLE IF NOT EXISTS tournages (contract INTEGER PRIMARY KEY, day TEXT NOT NULL, start TEXT NOT NULL, status TEXT NOT NULL DEFAULT '');
