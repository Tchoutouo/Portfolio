# Formulaire de contact, e-mails et anti-spam — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objectif :** brancher le formulaire existant sur une vraie API `POST /api/contact`. Elle envoie les deux e-mails de `Emails.dc.html`. Elle est protégée par un champ piège, une limite d'envois et Turnstile quand ses clés existent.

**Architecture :**
- La logique vit dans `src/lib/contact/` :
  - la configuration, lue à l'exécution ;
  - l'adresse IP du client ;
  - le limiteur, en mémoire ;
  - la vérification Turnstile ;
  - les gabarits d'e-mails et l'envoi Nodemailer ;
  - un gestionnaire `createContactHandler(deps)`, testable sans Next.
- `src/app/api/contact/route.ts` n'exporte que `POST = createContactHandler()`.
- L'API accepte deux formats d'entrée :
  - **JSON**, envoyé par le formulaire avec JavaScript : les réponses sont en JSON ;
  - **`application/x-www-form-urlencoded`**, envoyé sans JavaScript : la réponse est une redirection 303 vers la page d'origine, avec une ancre `#envoi-…`. La note correspondante, cachée par défaut, s'affiche grâce à `:target`.
- Ordre des contrôles :
  1. taille du corps ;
  2. origine ;
  3. champ piège ;
  4. validation ;
  5. présence du SMTP ;
  6. limite par IP ;
  7. Turnstile ;
  8. envoi.

**Stack :** celle du plan 1, plus nodemailer 10.6 et @types/nodemailer 8.

**Spec :** `docs/superpowers/specs/2026-12-04-portfolio-yvaltt-design.md`, § 3 (adresse de contact), § 5.5, § 5.10 et § 7.

## Contraintes globales

- **Secrets :**
  - `SMTP_PASS` et `TURNSTILE_SECRET_KEY` ne sont lus qu'à l'exécution.
  - Ils n'apparaissent jamais dans un journal ni dans le JavaScript envoyé au navigateur.
  - La clé de site Turnstile, elle, est publique : `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, lue au build.
- **Données des visiteurs :**
  - Aucune réponse ni aucun journal ne contient le détail d'une erreur SMTP, ni le nom, l'adresse ou le message d'un visiteur.
  - Le journal se limite à une ligne `contact: <événement>`, prise dans une liste fixe.
- **Sans `SMTP_HOST`, `SMTP_USER` ou `SMTP_PASS` :** l'API répond 503, et le formulaire propose d'écrire à `profile.contactEmail`.
- **Turnstile :** sans ses deux clés, il n'y a ni widget ni vérification. Le champ piège et la limite restent actifs.
- **Adresse IP :** c'est la dernière valeur de `X-Forwarded-For`, posée par Caddy, le seul proxy de confiance. À défaut, on utilise `unknown`.
- **Limite :** 5 envois par heure et par IP, en mémoire. Un envoi est compté après la validation et le contrôle du SMTP.
- **Notification :**
  - Elle part vers `CONTACT_TO`, ou `profile.contactEmail` par défaut, avec `Reply-To` = l'adresse du visiteur.
  - L'expéditeur est `SMTP_FROM`, ou `SMTP_USER` par défaut, avec le nom affiché « Yvan Tchoutouo ».
  - Si elle échoue, l'API répond 502.
- **Accusé de réception :**
  - Il est envoyé dans la langue de la page.
  - Il part après la notification, sans garantie : s'il échoue, l'échec est journalisé et la réponse reste 200.
- **Textes :**
  - La notification, destinée à Yvan, n'existe qu'en français, dans le code.
  - L'accusé de réception est dans `messages/{fr,en}.json`, sous l'espace `emails`.
  - Les libellés de sujet viennent de `contact.subjects`.
- **Règles du dépôt :** docs, commentaires et commits en français ; identifiants en anglais ; travail sur `dev`, avec un commit par tâche.

## Points d'attention pour la revue

1. **Un nom ou un message avec du HTML** (`<script>`, `"`, `&`). Attendu : il est échappé dans l'e-mail HTML et reste intact dans la version texte (tâche 2).
2. **Un `X-Forwarded-For` forgé** (`1.2.3.4, <vraie IP>`). Attendu : la limite porte sur la dernière valeur (tâche 1).
3. **Un corps énorme, un JSON illisible ou un type de contenu inconnu.** Attendu : 413 ou 400, jamais 500 (tâche 3).
4. **Un envoi sans JavaScript.** Attendu : ni JSON brut ni 404, mais une redirection 303 vers la page d'origine et une note visible (tâches 3 et 4).
5. **Le champ piège.** Attendu : il n'est ni visible, ni atteignable au clavier, ni lu par un lecteur d'écran (tâche 4).

---

### Task 1: briques serveur (configuration, IP, limite, Turnstile)

**Files:**
- Create: `src/lib/site.ts`, `src/lib/contact/config.ts`, `src/lib/contact/client-ip.ts`, `src/lib/contact/rate-limit.ts`, `src/lib/contact/turnstile.ts`
- Test: `tests/unit/contact-server.test.ts`

**Interfaces :**
- Produit :
  - `SITE_URL: string` (`src/lib/site.ts`) : `NEXT_PUBLIC_SITE_URL`, ou `https://yvaltt.com` par défaut, sans barre finale.
  - `TURNSTILE_SITE_KEY: string` (`config.ts`) : `process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ''`. La propriété est écrite en toutes lettres, pour que Next.js la remplace au build.
  - `type SmtpConfig = { host: string; port: number; secure: boolean; user: string; pass: string; from: string }`
  - `type ContactConfig = { smtp: SmtpConfig | null; to: string; turnstile: { siteKey: string; secret: string } | null }`
  - `readContactConfig(env = process.env, siteKey = TURNSTILE_SITE_KEY): ContactConfig`
  - `clientIp(headers: Headers): string`
  - `createRateLimiter({ limit, windowMs, maxKeys = 10_000 }): { hit(key: string, now?: number): boolean }`. `hit` renvoie `false` quand la limite est atteinte, sans rien enregistrer.
  - `verifyTurnstile({ token, ip, secret }, fetchImpl = fetch): Promise<boolean>`

- [ ] **Étape 1 : écrire les tests** (`tests/unit/contact-server.test.ts`)
  - `readContactConfig({}, '')` donne `smtp: null`, `to: 'yvantchoutouo13@gmail.com'` et `turnstile: null`.
  - Avec `SMTP_HOST`, `SMTP_USER` et `SMTP_PASS`, on obtient `port: 465`, `secure: true` et `from` = `SMTP_USER`.
  - `SMTP_PORT=587` donne `secure: false`. `SMTP_FROM` et `CONTACT_TO` sont respectés. Sans `SMTP_PASS`, `smtp` vaut `null`.
  - `turnstile` vaut `null` si la clé secrète ou la clé de site manque, et un objet quand les deux sont là.
  - `clientIp` :
    - `'1.2.3.4, 5.6.7.8'` donne `'5.6.7.8'` ;
    - `' 9.9.9.9 '` donne `'9.9.9.9'` ;
    - sans en-tête, on obtient `'unknown'`.
  - Limiteur :
    - 5 `hit` réussissent et le 6e échoue ;
    - une heure plus tard, les envois sont de nouveau acceptés ;
    - deux clés ne se gênent pas ;
    - au-delà de `maxKeys`, la clé la plus ancienne est oubliée.
  - `verifyTurnstile` :
    - `{ success: true }` donne `true`, `{ success: false }` donne `false` ;
    - si `fetch` échoue, on obtient `false` ;
    - un jeton vide donne `false` sans aucun appel ;
    - le corps envoyé contient `secret`, `response` et `remoteip`.
- [ ] **Étape 2 :** `npx vitest run tests/unit/contact-server.test.ts`. Attendu : ÉCHEC, car les modules sont absents.
- [ ] **Étape 3 :** implémenter.
  - `verifyTurnstile` fait un POST vers `https://challenges.cloudflare.com/turnstile/v0/siteverify`, en `URLSearchParams`, avec `AbortSignal.timeout(5000)`.
  - Le limiteur est une `Map<string, number[]>`, purgée à chaque `hit`.
- [ ] **Étape 4 :** relancer. Attendu : SUCCÈS.
- [ ] **Étape 5 :** commit `feat: briques serveur du formulaire (configuration, IP, limite, Turnstile)`.

### Task 2: gabarits d'e-mails et envoi

**Files:**
- Create: `src/lib/contact/emails.ts`, `src/lib/contact/mailer.ts`, `public/email/logo-y.png`
- Modify: `messages/fr.json`, `messages/en.json` (espace `emails`), `package.json` (nodemailer)
- Test: `tests/unit/contact-emails.test.ts`

**Interfaces :**
- Consomme : `ContactData` (`validate.ts`), `SmtpConfig` et `SITE_URL` (tâche 1), `routing` (pour les chemins localisés).
- Produit :
  - `type Email = { subject: string; html: string; text: string }`
  - `renderNotification(data: ContactData, sentAt: Date): Email`
  - `renderAcknowledgment(data: ContactData, options: { legalEmail: string; siteUrl: string }): Email`
  - `sendContactEmails(data, { smtp, to, legalEmail, siteUrl }, deps?: { createTransport?, now? }): Promise<{ acknowledged: boolean }>`. La fonction lève une `ContactSendError` quand la notification échoue.

**Textes :**
- En français, ce sont ceux de la maquette.
- L'anglais de l'accusé de réception est absent de la maquette. On le traduit fidèlement, en reprenant les mots déjà présents dans les maquettes anglaises. C'est un arbitrage à consigner.
- Valeurs dérivées :
  - [Prénom] : le premier mot du nom ;
  - [Extrait du message] : les 200 premiers caractères, coupés à la fin d'un mot, suivis de « … » ;
  - date : `5 décembre 2026 à 23:02 (UTC+7)`, fuseau `Asia/Ho_Chi_Minh`.
- Mise en page : un HTML en tableaux, avec styles en ligne, repris de la maquette (thème clair). Le logo est une image PNG hébergée à `<SITE_URL>/email/logo-y.png`, en 52 × 64, générée une fois depuis le logo avec sharp, car Gmail n'affiche pas le SVG.

- [ ] **Étape 1 : écrire les tests**
  - Objet de la notification :
    - `Nouveau message de Ada Lovelace · Une mission de développement logiciel` ;
    - sans sujet : `Nouveau message de Ada Lovelace`.
  - Un nom `<script>x</script>` apparaît échappé dans le HTML et intact dans le texte.
  - Le HTML contient `mailto:ada@example.com`, « Répondre à Ada Lovelace », la langue `EN` pour un envoi en anglais, et la date `5 décembre 2026 à 23:02 (UTC+7)` pour `2026-12-05T16:02:00Z`.
  - Le texte brut garde le message entier, retours à la ligne compris.
  - Accusé de réception en français :
    - objet `Votre message à Yvan Tchoutouo est bien arrivé` ;
    - titre `Merci Ada, votre message est bien arrivé.` ;
    - liens vers `https://yvaltt.com/fr/projets` et `/fr/recherche`.
  - Accusé de réception en anglais : objet `Your message to Yvan Tchoutouo has arrived`, liens vers `/en/projects` et `/en/research`.
  - Un message de 400 caractères donne un extrait d'au plus 201 caractères, terminé par « … ». Un message court reste entier.
  - Le pied de page contient l'adresse RGPD passée en option.
  - `sendContactEmails`, avec un faux transport :
    - deux e-mails partent ;
    - la notification va à `to`, avec `replyTo` = le visiteur et `from` = `"Yvan Tchoutouo" <from>` ;
    - l'accusé va au visiteur ;
    - si la notification échoue, une `ContactSendError` est levée et l'accusé n'est pas envoyé ;
    - si l'accusé échoue, on obtient `{ acknowledged: false }`.
- [ ] **Étape 2 :** lancer les tests. Attendu : ÉCHEC.
- [ ] **Étape 3 :** `npm install nodemailer@~10.6 @types/nodemailer@~8`, générer le logo, implémenter et ajouter les textes `emails.*` en FR et en EN.
- [ ] **Étape 4 :** `npx vitest run`. Attendu : SUCCÈS, test de parité des messages compris.
- [ ] **Étape 5 :** commit `feat: e-mails du formulaire (notification et accusé de réception)`.

### Task 3: l'API `POST /api/contact`

**Files:**
- Create: `src/lib/contact/handler.ts`, `src/app/api/contact/route.ts`
- Test: `tests/unit/contact-handler.test.ts`

**Interfaces :**
- Consomme : les tâches 1 et 2, plus `validateContact`.
- Produit : `createContactHandler(deps?: Partial<ContactDeps>): (request: Request) => Promise<Response>`, avec
  `ContactDeps = { readConfig, limiter, verify, send, log }`.

**Comportement :**

Les réponses JSON portent `Cache-Control: no-store`. Les redirections sont des 303, avec un `Location` relatif :
- `/fr` ou `/en` quand le champ `page` vaut `home` ou qu'il est absent ;
- `/fr/a-propos` ou `/en/about` quand `page` vaut `about`.

| Cas | JSON | Formulaire sans JS |
|---|---|---|
| Corps de plus de 16 Ko (`Content-Length` ou longueur lue) | 413 | `#envoi-indisponible` |
| En-tête `Origin` d'un autre hôte que `Host` | 403 | `#envoi-indisponible` |
| JSON illisible, ou ni JSON ni formulaire | 400 `{ errors: {} }` | — |
| Champ piège `website` non vide | 200 `{ ok: true }`, rien n'est envoyé | `#envoi-ok` |
| Champs invalides | 400 `{ errors }` | `#envoi-invalide` |
| SMTP non configuré | 503 | `#envoi-indisponible` |
| Limite atteinte | 429 | `#envoi-limite` |
| Turnstile configuré et jeton refusé | 403 | `#envoi-indisponible` |
| Notification en échec | 502 | `#envoi-indisponible` |
| Envoyé | 200 `{ ok: true }` | `#envoi-ok` |

Lecture des champs :
- dans le formulaire sans JS, `ok` vaut `true` si sa valeur est `true` ou `on`, et le jeton Turnstile vient de `cf-turnstile-response` ;
- en JSON, le jeton vient de `turnstile`.

- [ ] **Étape 1 : écrire les tests.** Une ligne du tableau par test, dans les deux formats quand la case existe. S'y ajoutent :
  - la limite porte sur la dernière valeur de `X-Forwarded-For` ;
  - `verify` n'est appelé que si `turnstile` est configuré, et avec le bon jeton ;
  - `send` reçoit les données validées, avec les espaces retirés ;
  - `log` ne reçoit que des événements de la liste fixe, sans aucune donnée du visiteur.
- [ ] **Étape 2 :** lancer les tests. Attendu : ÉCHEC.
- [ ] **Étape 3 :** implémenter.
- [ ] **Étape 4 :** lancer les tests, puis `npm run lint` et `npm run typecheck`. Attendu : SUCCÈS.
- [ ] **Étape 5 :** commit `feat: API POST /api/contact`.

### Task 4: formulaire (champ piège, Turnstile, envoi sans JS), documentation et mise en ligne

**Files:**
- Create: `src/components/contact/Turnstile.tsx`
- Modify:
  - `src/components/contact/ContactForm.tsx`, `ContactSection.tsx` ;
  - `src/styles/contact.css` ;
  - `messages/*.json` (`contact.noJsSent`, `contact.noJsInvalid`) ;
  - `playwright.config.ts` (clés publiques vides au build des tests) ;
  - `.env.example`, `deploy/README.md`, `tests/e2e/contact-form.spec.ts`.

**Changements :**
- **Champ piège :**
  - `website`, non contrôlé, dans un conteneur `aria-hidden="true"` placé hors de l'écran ;
  - `tabIndex={-1}` et `autoComplete="off"` ;
  - le JavaScript lit sa valeur au moment de l'envoi.
- **Champ caché `page`** (`home` ou `about`), transmis par `ContactSection`.
- **Widget Turnstile**, seulement si `TURNSTILE_SITE_KEY` est défini :
  - script `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`, chargé une fois ;
  - le jeton est ajouté au corps JSON, et le widget est réinitialisé après chaque envoi.
- **Notes sans JavaScript :**
  - `#envoi-ok` : `contact.noJsSent` ;
  - `#envoi-invalide` : `contact.noJsInvalid` ;
  - `#envoi-limite` : `contact.errRate` ;
  - `#envoi-indisponible` : `contact.errUnavailable`.
  - Elles sont cachées par défaut et s'affichent par `:target`. Les deux nouveaux textes, absents des maquettes, sont écrits dans le ton du site ; c'est un arbitrage.

- [ ] **Étape 1 : écrire les tests e2e**
  - Sans simulation de l'API, le serveur de test n'a pas de SMTP : la réponse 503 affiche l'invitation à écrire directement.
  - Sans JavaScript (`javaScriptEnabled: false`) :
    - un envoi valide mène à `#envoi-indisponible`, où la note est visible et donne le lien `mailto:` ;
    - un envoi vide mène à `#envoi-invalide`.
  - Le champ `website` est dans un conteneur `aria-hidden="true"` et porte `tabindex="-1"`.
- [ ] **Étape 2 :** `npx playwright test tests/e2e/contact-form.spec.ts`. Attendu : ÉCHEC sur les nouveaux tests.
- [ ] **Étape 3 :** implémenter. Puis vérifier une fois le widget à la main, en développement, avec la clé de test Cloudflare `1x00000000000000000000AA`.
- [ ] **Étape 4 :** lancer toute la suite. Attendu : lint, types, unitaires et e2e en SUCCÈS.
- [ ] **Étape 5 : documentation**
  - `.env.example` : `CONTACT_TO`, `SMTP_*`, `SMTP_FROM`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` et `TURNSTILE_SECRET_KEY`, sans valeurs.
  - `deploy/README.md`, nouvelle section « Activer le formulaire » :
    - les lignes de `web.env` ;
    - la clé de site Turnstile ;
    - le redéploiement.
- [ ] **Étape 6 :** commit `feat: formulaire branché sur l'API (champ piège, Turnstile, envoi sans JavaScript)`, puis mise en ligne.
  - Avancer `main` en avance rapide et pousser.
  - Lancer `deploy.sh` à la main sur le VPS, tant que la clé de la CI n'est pas installée.
  - Vérifier en ligne :
    - un POST JSON valide donne 503 ;
    - un envoi sans JS donne 303 vers `/fr#envoi-indisponible`.
