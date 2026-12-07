# Mesure d'audience (Umami) — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** mesurer l'audience de yvaltt.com avec un Umami auto-hébergé sur `stats.yvaltt.com`, sans cookies, et suivre les sept événements d'IMPLEMENTATION.md § 10 sans aucun texte saisi par le visiteur.

**Architecture :**
- **Côté site.** Un module typé, `src/lib/analytics.ts`, fournit trois choses :
  - la configuration du script, insérée dans la mise en page seulement si l'identifiant du site est un UUID ;
  - `track()`, pour les événements déclenchés par le code ;
  - `eventAttributes()`, pour les liens : le script d'Umami suit lui-même les attributs `data-umami-event`.
- **Côté serveur.** Une pile versionnée dans `deploy/umami/` :
  - un Compose avec Umami 3.5.1 et Postgres 16 sur un réseau interne, Umami seul sur `web` ;
  - une sauvegarde quotidienne testée ;
  - un script de premier lancement, qui remplace le mot de passe par défaut et crée le site ;
  - un bloc Caddy, ajouté en dernier.

**Tech Stack :** Next.js 16 (`next/script`), Vitest, Playwright, `ghcr.io/umami-software/umami:3.5.1`, `postgres:16-alpine`, Docker Compose, systemd, Caddy, bash.

**Spec :** `docs/superpowers/specs/2026-12-04-portfolio-yvaltt-design.md` (§ 5.8 et § 5.11), avec `docs/design/IMPLEMENTATION.md` § 10.

## Global Constraints

**Ce que la spec impose**
- Umami est auto-hébergé sur `stats.yvaltt.com`, sans cookies. Son script n'est inséré que si l'identifiant du site est défini (§ 5.8).
- Les événements viennent d'IMPLEMENTATION.md § 10 :
  - `contact_cta_click` ;
  - `contact_form_submit` (succès/échec) ;
  - `assistant_open` ;
  - `assistant_question` (sans le texte de la question) ;
  - `cv_download` ;
  - `lang_switch` ;
  - `case_study_open`.
- Aucun texte saisi par le visiteur, ni dans les données d'un événement, ni dans une adresse.
- L'identifiant et l'adresse du script sont des valeurs publiques, lues au build dans `.env.production` : `NEXT_PUBLIC_UMAMI_WEBSITE_ID` et `NEXT_PUBLIC_UMAMI_SRC`. Les tests e2e les vident.
- Dans `/opt/umami`, Umami et Postgres sont sur un réseau interne. Seul Umami est sur `web`, et aucun port n'est publié (§ 5.11).
- Postgres est sauvegardé chaque jour, avec 14 sauvegardes gardées (§ 5.11).

**Ce que le serveur impose**
- Le mot de passe administrateur est changé dès l'installation (§ 5.11). Il est gardé dans un fichier root 600 et n'est jamais affiché. Caddy ne sert Umami qu'après ce changement.
- Avant toute modification, le Caddyfile est sauvegardé. Il est rechargé à chaud, puis on vérifie n8n (`/healthz` 200) et dlmm (401).
- Les changements du VPS sont annoncés à Yvan avant d'être faits.
- Les secrets ne vont jamais dans le dépôt, les journaux ou la sortie des commandes. Ni `docker compose config` (sauf avec des valeurs factices), ni `env`, ni `set -x`.

**Ce que le dépôt impose**
- Docs, commentaires et commits sont en français ; les identifiants en anglais.
- Les commits se terminent par « Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com> ».

## Review Focus

1. **Script bloqué ou Umami en panne** (bloqueur de publicités, `stats.yvaltt.com` hors service). Le site marche à l'identique : `track()` ne lève jamais d'erreur et ne retarde aucune navigation. Couvert par les tests unitaires de `track` (Task 1).
2. **Texte du visiteur.** Ni la question tapée dans l'assistant ni les champs du formulaire n'apparaissent dans un événement. Couvert par l'e2e de la Task 2, qui sérialise les événements captés.
3. **Sauvegarde qui échoue** (Postgres arrêté, dump tronqué). Aucun fichier partiel ne reste, les anciennes sauvegardes sont gardées, et la rétention garde les 14 plus récentes même si des jours manquent. Couvert par `test_backup.sh` (Task 3).
4. **Mot de passe par défaut d'Umami exposé.** Caddy n'est branché qu'après le premier lancement, et `admin`/`umami` est refusé. Vérifié à la Task 4, depuis le conteneur puis à travers Caddy.
5. **Adresse IP forgée.** Umami doit prendre l'adresse que Caddy écrit dans `X-Forwarded-For`, jamais un en-tête du visiteur comme `True-Client-IP`. Réglé par `CLIENT_IP_HEADER=x-forwarded-for` (Task 3) et vérifié en ligne avec un en-tête forgé (Task 5).

---

### Task 1 : module de mesure et insertion du script

**Files:**
- Create: `src/lib/analytics.ts`
- Modify:
  - `src/app/[locale]/layout.tsx` (script en fin de `<body>`) ;
  - `.env.production`, `.env.example` ;
  - `playwright.config.ts` (variables vidées).
- Test:
  - `tests/unit/analytics.test.ts` ;
  - `tests/e2e/analytics.spec.ts`.

**Interfaces:**
- Produces:

```ts
export type AnalyticsEvents = {
  contact_cta_click: { location: 'header' | 'menu' | 'article' };
  contact_form_submit: { result: 'sent' | 'invalid' | 'rate' | 'unavailable' };
  assistant_open: undefined;
  assistant_question: { via: 'suggestion'; topic: string } | { via: 'typed' };
  cv_download: { location: 'hero' | 'about' | 'footer' };
  lang_switch: { from: Locale; to: Locale };
  case_study_open: { slug: string; location: 'card' | 'dialog' | 'graph' | 'next' };
};
type EventArgs<K extends keyof AnalyticsEvents> = AnalyticsEvents[K] extends undefined ? [] : [data: AnalyticsEvents[K]];
export function track<K extends keyof AnalyticsEvents>(name: K, ...args: EventArgs<K>): void;
export function eventAttributes<K extends keyof AnalyticsEvents>(name: K, ...args: EventArgs<K>): Record<string, string>;
export const UMAMI_DEFAULT_SRC = 'https://stats.yvaltt.com/script.js';
export function umamiScript(input: { websiteId?: string; src?: string; siteUrl: string }):
  { src: string; websiteId: string; domains: string } | null;
```

Plus, dans le même fichier, `declare global { interface Window { umami?: { track(name: string, data?: Record<string, unknown>): unknown } } }`.

- [ ] **Step 1 : écrire les tests unitaires (`tests/unit/analytics.test.ts`)**
  - `umamiScript` :
    - renvoie `null` sans identifiant, avec `''`, et avec `'pas-un-uuid'` ;
    - avec `websiteId: '0b5f6a51-2c1e-4d0a-9f3e-6a7b8c9d0e1f'` et `siteUrl: 'https://yvaltt.com'`, renvoie `{ src: UMAMI_DEFAULT_SRC, websiteId, domains: 'yvaltt.com' }` ;
    - garde `src: 'https://stats.example.org/s.js'` ;
    - renvoie `null` pour `src: 'http://stats.yvaltt.com/script.js'` et pour `src: 'javascript:alert(1)'`.
  - `track` (avec `vi.stubGlobal('window', …)`) :
    - appelle `window.umami.track('lang_switch', { from: 'fr', to: 'en' })`, et `track('assistant_open')` appelle `window.umami.track('assistant_open', undefined)` ;
    - ne fait rien sans `window` et sans `window.umami` ;
    - ne lève pas si `umami.track` lève ;
    - n'émet aucun rejet non traité si `umami.track` renvoie une promesse rejetée.
  - `eventAttributes` :
    - `('case_study_open', { slug: 'solvilo', location: 'card' })` donne `{ 'data-umami-event': 'case_study_open', 'data-umami-event-slug': 'solvilo', 'data-umami-event-location': 'card' }` ;
    - `('assistant_open')` donne `{ 'data-umami-event': 'assistant_open' }`.

- [ ] **Step 2 : lancer `npx vitest run tests/unit/analytics.test.ts`**
Expected : FAIL, le module est introuvable.

- [ ] **Step 3 : écrire `src/lib/analytics.ts`**
Pour l'identifiant, un UUID (Zod `z.uuid()` ou une expression régulière). `src` doit être une adresse `https:`. `domains` est le `hostname` de `siteUrl`. `track` tolère tout : il entoure l'appel d'un `try`, et rattache un `.catch` vide à une promesse renvoyée.

- [ ] **Step 4 : relancer le test unitaire**
Expected : PASS.

- [ ] **Step 5 : test e2e `tests/e2e/analytics.spec.ts`, « sans identifiant, aucun script Umami »**
Sur `/fr`, `script[data-website-id]` doit avoir un compte de 0.

Dans `playwright.config.ts`, `webServer.env` vide `NEXT_PUBLIC_UMAMI_WEBSITE_ID` et `NEXT_PUBLIC_UMAMI_SRC`. Ce test passe déjà avant la Task 5 : il deviendra un garde-fou d'herméticité, et la Task 5 le prouve par mutation.

- [ ] **Step 6 : insérer le script dans `src/app/[locale]/layout.tsx`**
`umamiScript({ websiteId: process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID, src: process.env.NEXT_PUBLIC_UMAMI_SRC, siteUrl: SITE_URL })`, puis `{umami && <Script src={umami.src} data-website-id={umami.websiteId} data-domains={umami.domains} strategy="afterInteractive" />}`.

`SITE_URL` vient de `src/lib/site.ts`.

- [ ] **Step 7 : documenter les deux variables**
Dans `.env.production`, les deux variables sont vides, avec un commentaire : « vide = pas de script ; l'adresse vide = https://stats.yvaltt.com/script.js ».

Dans `.env.example`, la même chose dans la section « Mesure d'audience ».

- [ ] **Step 8 : vérifier**
Run : `npm run lint && npm run typecheck && npx vitest run && npx playwright test tests/e2e/analytics.spec.ts`.
Expected : tout passe.

- [ ] **Step 9 : commit**
`feat: module de mesure d'audience et script Umami inséré seulement avec un identifiant`

### Task 2 : les sept événements

**Files:**
- Modify :
  - `Header.tsx`, `MobileMenu.tsx`, `LanguageSwitch.tsx` (`src/components/layout/`) ;
  - `blog/ArticleLayout.tsx`, `home/Hero.tsx`, `about/AboutHero.tsx`, `layout/Footer.tsx` ;
  - `ProjectLinkAnchor.tsx`, `ProjectCard.tsx`, `ProjectDialog.tsx` (`src/components/projects/`) ;
  - `graph/GraphPanel.tsx`, `case-study/NextProject.tsx` ;
  - `contact/ContactForm.tsx`, `assistant/AssistantWidget.tsx`, `assistant/AssistantPanel.tsx`.
- Test: `tests/e2e/analytics.spec.ts`.

**Interfaces:**
- Consumes : `track`, `eventAttributes` et `AnalyticsEvents` (Task 1).
- Produces :
  - `ProjectLinkAnchor` reçoit une prop obligatoire `location: 'card' | 'dialog'` ;
  - `ask(text: string, origin: AnalyticsEvents['assistant_question'])` dans `AssistantPanel`.

Où chaque événement est posé :

| Événement | Mécanisme | Où, avec quelles données |
|---|---|---|
| `contact_cta_click` | attributs | bouton du `Header` (`header`), bouton de `MobileMenu` (`menu`), bouton d'`ArticleLayout` (`article`) |
| `cv_download` | attributs | lien CV de `Hero` (`hero`), d'`AboutHero` (`about`) et du `Footer` (`footer`) |
| `lang_switch` | attributs | liens de `LanguageSwitch` **non actifs** seulement : `{ from: langue active, to: langue du lien }` |
| `case_study_open` | attributs | lien d'étude de cas de `ProjectLinkAnchor` (`card` dans `ProjectCard`, `dialog` dans `ProjectDialog`), lien de `GraphPanel` (`graph`), lien de `NextProject` (`next`), avec `slug` |
| `contact_form_submit` | `track` | dans `ContactForm` : `invalid` pour un refus côté client ; sinon le `status` de `post()` (`sent`, `invalid`, `rate`, `unavailable`) |
| `assistant_open` | `track` | clic sur le lanceur (`AssistantWidget`) |
| `assistant_question` | `track` | dans `ask()`, après les gardes (question vide, réponse en cours) ; les puces passent `{ via: 'suggestion', topic: key }`, la saisie `{ via: 'typed' }` |

- [ ] **Step 1 : écrire les tests e2e dans `tests/e2e/analytics.spec.ts`**

La capture des appels à `track` passe par un `page.addInitScript`, qui pose un faux `window.umami` :

```ts
window.umami = {
  track: (name, data) => {
    (window.__events ??= []).push({ name, data });
    return Promise.resolve();
  },
};
```

Liste des tests :

1. **Desktop, `/fr`.**
   - Le bouton « Me contacter » de l’en-tête porte `data-umami-event="contact_cta_click"` et `data-umami-event-location="header"`.
   - Le lien « EN, English » porte `lang_switch`, avec `from` = `fr` et `to` = `en`.
   - Le lien « FR, Français » n'a pas d'attribut `data-umami-event`.
2. **Mobile, `/fr`.** Dans le menu ouvert, le bouton de contact porte `contact_cta_click` avec `location` = `menu`.
3. **Études de cas.**
   - Sur `/fr/projets`, le lien d'étude de cas de la carte Solvilo porte `case_study_open` avec `slug` = `solvilo` et `location` = `card`. Après « Détails du projet Solvilo », le lien de la fenêtre porte `location` = `dialog`.
   - Sur `/fr/projets/solvilo`, le lien du projet suivant porte `location` = `next`.
   - Dans le HTML servi de `/fr`, avant le chargement du graphe, le lien du panneau porte `location` = `graph`.
4. **Assistant (faux `umami`).** Les événements captés sont, dans l'ordre :
   - à l'ouverture du lanceur, `{ name: 'assistant_open' }` ;
   - pour la puce « Parle-moi de Solvilo », `{ name: 'assistant_question', data: { via: 'suggestion', topic: 'solvilo' } }` ;
   - après la réponse, la saisie de « Question confidentielle 4242 » puis Entrée, `{ via: 'typed' }`.

   `JSON.stringify(events)` ne contient ni `confidentielle` ni `4242`.
5. **Formulaire (faux `umami`, `/api/contact` simulé comme dans `contact-form.spec.ts`).**
   - Un envoi vide donne `{ result: 'invalid' }`.
   - Un envoi valide, avec une réponse 200, donne `{ result: 'sent' }`.
   - Le même envoi avec une réponse 429 donne `{ result: 'rate' }`.
   - Les événements captés ne contiennent aucune valeur saisie (nom, adresse, message).

- [ ] **Step 2 : lancer `npx playwright test tests/e2e/analytics.spec.ts`**
Expected : FAIL, avec des attributs absents et des événements non captés.

- [ ] **Step 3 : poser les événements comme dans le tableau**
Les attributs passent par `{...eventAttributes(…)}` sur le `Link` ou le `a`. Les appels à `track` se font dans les gestionnaires existants.

- [ ] **Step 4 : relancer, puis les suites voisines**
Run : `npx playwright test tests/e2e/analytics.spec.ts tests/e2e/layout.spec.ts tests/e2e/contact-form.spec.ts tests/e2e/assistant.spec.ts tests/e2e/projects.spec.ts tests/e2e/graph.spec.ts tests/e2e/case-studies.spec.ts`.
Expected : tout passe.

- [ ] **Step 5 : commit**
`feat: les sept événements de mesure d'audience, sans texte du visiteur`

### Task 3 : la pile Umami, versionnée

**Files:**
- Create, dans `deploy/umami/` :
  - `compose.yml`, `backup.sh` ;
  - `umami-backup.service`, `umami-backup.timer` ;
  - `first-run.sh`, `first-run.mjs` ;
  - `tests/test_backup.sh`.
- Modify :
  - `.github/workflows/ci-deploy.yml` (shellcheck et le nouveau test) ;
  - `deploy/README.md` (section « Mesure d'audience (Umami) »).

**Interfaces:**
- Produces : sur le VPS, `/opt/umami/{compose.yml, .env, admin-password, bin/{backup.sh, first-run.sh, first-run.mjs}, backups/}`, les conteneurs `umami` (port 3000) et `umami-db`, et le minuteur `umami-backup.timer`.
- `first-run.sh` affiche sur sa sortie standard l'identifiant du site, et rien d'autre.

- [ ] **Step 1 : écrire `deploy/umami/tests/test_backup.sh`**
Même style que `deploy/vps/tests/test_lib.sh`. Un faux `docker` est placé en tête du `PATH`, et `UMAMI_ROOT` pointe vers un dossier temporaire. Le faux `docker` répond à `exec umami-db pg_dump …` selon `FAKE_DUMP` :
- `ok` : un dump qui finit par `-- PostgreSQL database dump complete` ;
- `truncated` : un dump sans cette ligne ;
- `fail` : sortie 1.

Cas testés :
1. **Succès.**
   - Un seul `backups/umami-AAAAMMJJTHHMMSSZ.sql.gz` est créé, en droits 600.
   - `gzip -t` passe, et le contenu décompressé est le faux dump.
   - Aucun `.part` ne reste.
2. **Rétention.** Avec 15 dumps anciens déjà là (noms datés), il en reste 14 après le lancement : le nouveau et les 13 plus récents. Les plus vieux sont partis.
3. **Échec.**
   - `fail` et `truncated` sortent avec un code ≠ 0.
   - Aucun nouveau fichier, aucun `.part`.
   - Les dumps existants sont intacts (même nombre).

- [ ] **Step 2 : lancer `bash deploy/umami/tests/test_backup.sh`**
Expected : échecs, `backup.sh` est absent.

- [ ] **Step 3 : écrire `deploy/umami/backup.sh`**
Le dump suit ce chemin, sous `set -euo pipefail` et `umask 077` :
1. `docker exec umami-db pg_dump -U umami -d umami --no-owner --no-privileges | gzip` vers un fichier `.part`.
2. Contrôle : le flux décompressé contient la ligne `-- PostgreSQL database dump complete`. Utiliser `grep -c` ou `tail`, jamais `grep -q` dans un tube sous `pipefail`.
3. `mv` vers le nom final.
4. Suppression de tout au-delà des 14 plus récents, triés par nom.

Un `trap` efface le `.part`. La dernière ligne écrite donne le fichier et sa taille.

- [ ] **Step 4 : relancer le test**
Expected : `OK : N tests`.

- [ ] **Step 5 : écrire les fichiers de configuration et le premier lancement**
- **`compose.yml`.** `name: umami` ; `db` en `postgres:16-alpine`, `container_name: umami-db`, volume nommé, réseau `internal` (`internal: true`), test `pg_isready` ; `umami` en `ghcr.io/umami-software/umami:3.5.1`, `container_name: umami`, `init: true`, `depends_on` sur la base en bonne santé, réseaux `internal` et `web` (externe), test `curl -fsS http://localhost:3000/api/heartbeat`. Aucun `ports:`. Environnement d'Umami :
  - `DATABASE_URL=postgresql://umami:${POSTGRES_PASSWORD}@db:5432/umami` ;
  - `APP_SECRET` et `TWO_FACTOR_ENCRYPTION_KEY`, avec `${…:?}` ;
  - `CLIENT_IP_HEADER=x-forwarded-for` ;
  - `DISABLE_TELEMETRY=1`.
- **`umami-backup.service`.** `Type=oneshot`, `ExecStart=/opt/umami/bin/backup.sh`, après `docker.service`.
- **`umami-backup.timer`.** `OnCalendar=*-*-* 03:30:00`, `RandomizedDelaySec=15min`, `Persistent=true`.
- **`first-run.sh`.** Crée `admin-password` (`openssl rand -hex 24`, umask 077) s'il manque, puis lance `docker exec -i umami node --input-type=module -e "$(cat first-run.mjs)" < admin-password`. Le secret passe par l'entrée standard, jamais par la ligne de commande.
- **`first-run.mjs`.** Tourne sur Node 22, avec `fetch` vers `http://localhost:3000/api` :
  1. connexion avec le mot de passe enregistré ;
  2. sinon, connexion avec `admin`/`umami`, puis `POST /me/password`, puis nouvelle connexion ;
  3. échec si `admin`/`umami` est encore accepté ;
  4. `GET /websites` ;
  5. création de `{ name: 'yvaltt.com', domain: 'yvaltt.com' }` si absent ;
  6. `console.log(site.id)`.

  Les messages d'erreur ne citent que des codes HTTP.

- [ ] **Step 6 : CI et documentation**
- **CI.** `shellcheck -x` couvre `deploy/umami/*.sh deploy/umami/tests/*.sh`, et l'étape de tests lance `bash deploy/umami/tests/test_backup.sh`.
- **`deploy/README.md`, section « Mesure d'audience (Umami) ».**
  - L'adresse.
  - Le compte `admin` et le fichier du mot de passe, à lire soi-même. Si le mot de passe est changé dans l'interface, mettre le fichier à jour.
  - La double authentification, conseillée.
  - Les événements, dans un tableau.
  - Comment exclure ses visites : `localStorage.setItem('umami.disabled', '1')` sur yvaltt.com.
  - L'arborescence, les commandes courantes, la mise à jour de version (sauvegarde d'abord), la restauration.
  - L'installation, dans l'ordre.

- [ ] **Step 7 : vérifier**
Run :
```
bash deploy/umami/tests/test_backup.sh
POSTGRES_PASSWORD=x APP_SECRET=x TWO_FACTOR_ENCRYPTION_KEY=x docker compose -f deploy/umami/compose.yml config --quiet
```
Expected : `OK`, puis aucune sortie. La validation n'utilise que des valeurs factices et est faite en local, si Docker est là. shellcheck est lancé s'il est disponible, sinon la CI s'en charge.

- [ ] **Step 8 : commit**
`feat: pile Umami versionnée (Compose, sauvegarde testée, premier lancement)`

### Task 4 : installation sur le VPS (exploitation, pas de TDD)

- [ ] **Step 1 : annoncer à Yvan** (une ligne) : `/opt/umami`, deux conteneurs, un minuteur systemd, et le bloc Caddy `stats.yvaltt.com`.
- [ ] **Step 2 : copier les fichiers par `scp -p`**
  - `compose.yml` dans `/opt/umami/` ;
  - les scripts dans `/opt/umami/bin/` ;
  - les unités dans `/etc/systemd/system/`.
- [ ] **Step 3 : générer `/opt/umami/.env`**
Seulement s'il est absent, avec umask 077 :
  - `POSTGRES_PASSWORD` = `openssl rand -hex 24` ;
  - `APP_SECRET` et `TWO_FACTOR_ENCRYPTION_KEY` = `openssl rand -hex 32`.

  Rien n'est affiché. Expected : `stat -c '%a %U'` donne `600 root`.
- [ ] **Step 4 : démarrer**
`docker compose -f /opt/umami/compose.yml up -d`, puis attendre `healthy` sur les deux conteneurs.
Expected : `docker port umami` est vide, et `umami-db` n'est que sur `umami_internal`.
- [ ] **Step 5 : premier lancement**
`bash /opt/umami/bin/first-run.sh`. Expected : un UUID, et un second lancement redonne le même UUID sans rien changer.
- [ ] **Step 6 : sauvegardes**
  1. `systemctl daemon-reload` et `enable --now umami-backup.timer`, puis `systemctl start umami-backup.service`.
  2. Expected : un dump en droits 600.
  3. Restauration d'essai dans un Postgres jetable (`--network none`). Expected : la table `website` compte 1 ligne.
- [ ] **Step 7 : Caddy**
  1. Copier le Caddyfile en `Caddyfile.bak-<horodatage UTC>`.
  2. Ajouter :

     ```
     stats.yvaltt.com {
     	encode zstd gzip
     	header Strict-Transport-Security "max-age=31536000"
     	reverse_proxy umami:3000
     }
     ```

     avec un commentaire.
  3. `caddy validate`, puis `caddy reload`.

  Expected :
  - `https://stats.yvaltt.com/login` répond 200 ;
  - `/script.js` répond 200, du JavaScript ;
  - une connexion `admin`/`umami` à travers Caddy répond 401 ;
  - `yvaltt.com/fr` répond 200, `n8n /healthz` 200, `dlmm` et `dlmm-test` 401.
- [ ] **Step 8 : registre.** Une ligne par résultat, et l'identifiant du site, qui est public.

### Task 5 : mise en service sur le site et contrôles en ligne

**Interfaces:**
- Consumes : l'identifiant du site (Task 4).

- [ ] **Step 1 : renseigner `.env.production`**
`NEXT_PUBLIC_UMAMI_WEBSITE_ID=<uuid>`, et `NEXT_PUBLIC_UMAMI_SRC=https://stats.yvaltt.com/script.js`.
- [ ] **Step 2 : prouver l'herméticité par mutation**
Retirer les deux lignes vides de `playwright.config.ts`, puis lancer le test « sans identifiant ». Expected : FAIL, le script est présent. Remettre les lignes, relancer. Expected : PASS.
- [ ] **Step 3 : suite complète**
Lint, typage, unitaires, e2e. Expected : 0 échec.
- [ ] **Step 4 : mettre en ligne**
Commit `feat: mesure d'audience activée (identifiant du site Umami)`, avance rapide de `main`, push des deux branches, puis `deploy.sh <sha complet>`. Expected : code 0.
- [ ] **Step 5 : contrôles en ligne**
Faits avec Playwright sur https://yvaltt.com, puis avec l'API d'Umami depuis le conteneur (mot de passe lu sur l'entrée standard).

Dans le navigateur, sur `/fr` puis `/en` :
- un seul `script[data-website-id]` ;
- `POST https://stats.yvaltt.com/api/send` répond 200 pour la page vue ;
- après le changement de langue, toujours un seul script, et une deuxième page vue ;
- le bouton de contact, le lanceur et une puce de l'assistant envoient leurs événements.

Côté Umami :
- les pages vues et les noms d'événements attendus apparaissent ;
- un `POST /api/send` envoyé avec l'en-tête forgé `True-Client-IP: 8.8.8.8` ne crée aucune session aux États-Unis.
- [ ] **Step 6 : remettre les statistiques à zéro**
`POST /api/websites/<id>/reset`, pour qu'Yvan démarre sans les visites de contrôle. Expected : les statistiques sont à 0.
- [ ] **Step 7 : documentation et suivi**
Mettre à jour la mémoire et le README si besoin, puis envoyer une ligne d'étape à Yvan.
