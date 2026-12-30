# Espace admin (CRM) — lemensprod.com/admin

Page réservée à l'admin : liste des prospects et clients, étape du pipeline, relances du jour en tête, notes.
Code : `admin/index.html` + `src/pages/Admin.jsx` (page), `functions/api/admin/[[path]].js` + `functions/_lib/admin.js` (API), `migrations/0001_admin.sql` (base D1).
Aucune donnée n'est servie sans connexion : toutes les routes (sauf demande de code et connexion) exigent une session. Aucune coordonnée réelle dans le dépôt ni dans le bundle.

## En local (rien n'est envoyé, rien n'est en ligne)
```
npm run admin      # API + site sur http://localhost:5174/admin/ (compte local tito@exemple.test, code affiché sur la page)
npm test           # droits, connexion, validation
```
Base locale : `.dev-admin/admin.db` (ignorée par git ; elle reprend les fiches du portail local).

## Mise en ligne (à faire par le propriétaire du compte Cloudflare, avec Anas si besoin)
1. Créer une base D1 (ex. `lemensprod-admin`) et appliquer `migrations/0001_admin.sql`.
2. Lier la base au projet Pages sous le nom **`DB`** (Pages → Settings → Bindings → D1), en Production.
3. Ajouter l'admin : `npx wrangler d1 execute lemensprod-admin --remote --command "INSERT INTO admin_users (email, name) VALUES ('<e-mail de Tito>', 'Tito')"`.
4. Envoi du code par e-mail : compte Resend (ou équivalent), domaine lemensprod.com vérifié (DNS), puis secrets Pages `RESEND_API_KEY` et `MAIL_FROM` (ex. `Lemen's Prod <admin@lemensprod.com>`). Sans eux personne ne peut se connecter.
5. Ne jamais définir de variable `DEV` en ligne (elle n'a d'effet qu'en local, mais ne la mettez pas).
6. Règle de limitation Cloudflare (WAF → Rate limiting) sur `/api/admin/*` : 20 requêtes/minute par IP.
7. Importer les vraies fiches : exporter les fiches de `.dev-admin/admin.db` (ou du CRM Notion) en SQL, puis `wrangler d1 execute ... --remote --file=...` depuis le Mac, jamais via le dépôt.
8. Tester en prévisualisation d'abord (branche), puis fusionner.

## Limites connues
- Pas de suppression de fiche ni de gestion de plusieurs admins dans l'interface (ajout par SQL).
- Le CRM ne contacte personne : aucune relance n'est envoyée.
- Le runtime D1/Pages réel n'a pas été testé (wrangler non installé) ; les tests utilisent un D1 simulé sur SQLite.
