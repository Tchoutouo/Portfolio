# Portfolio YVALTT — document de conception

Date : 2026-12-04 · Statut : validé par Yvan le 2026-12-04

## 1. Intention

Yvan Tchoutouo est ingénieur logiciel et IA, basé à Hanoï et disponible immédiatement. Le site doit permettre à un recruteur, un client ou un chercheur de comprendre vite ce qu'il sait faire, de le vérifier sur des projets réels, puis de lui écrire. Les motifs de contact prévus sont un poste, une mission, une intégration ou un agent IA, une formation ou une collaboration de recherche.

Le travail consiste à transformer le canevas Design « Portfolio YVALTT » en site de production bilingue : français par défaut, anglais en second. Le site est ensuite mis en ligne sur https://yvaltt.com, à la place de la page « Bientôt en ligne ».

Sources, par ordre de priorité en cas de conflit :

1. ce document, qui consigne les décisions prises avec Yvan et les choix de conception signalés comme tels ;
2. les maquettes du canevas (`*.dc.html`) : apparence, comportements et textes FR/EN ;
3. `IMPLEMENTATION.md` du canevas : architecture, adresses, API, référencement, accessibilité ;
4. le dossier de design (Claude Doc « Portfolio YVALTT — dossier de design »).

Le canevas est à l'adresse https://claude.ai/artifact/Ri7cCFLuNBnAynidpt15Vn et le dossier à https://claude.ai/artifact/QUqtsbu36q7vsQsqVR6rbo. Une copie locale se trouve dans `docs/design/` :

- `mockups/` : les 16 plans ;
- `IMPLEMENTATION.md` et `canvas.json` ;
- `assets/` : la photo d'Yvan et les captures de Kagoo et Solvilo.

Deux paires de plans sont des variantes d'un même fichier :

- `Home.dc.html` et `Mobile.dc.html` sont la même page responsive, vue à 1440 px et à 390 px ;
- les trois `CaseStudy*.dc.html` partagent un même modèle, et seule la constante `CS_ID` change (`kgb`, `goo`, `solv`).

## 2. Objectifs, non-objectifs, anti-objectifs

### Objectifs

- Les 7 modèles de pages des maquettes, fidèles à 1440 px et à 390 px, en thème sombre (par défaut) et en thème clair :
  - accueil ;
  - projets ;
  - étude de cas (3 complètes et 13 pages légères) ;
  - à propos ;
  - publications ;
  - blog ;
  - article.
- Les éléments communs : en-tête, footer, bouton de retour en haut et assistant IA.
- Un formulaire de contact qui envoie réellement deux e-mails : la notification à Yvan et l'accusé de réception au visiteur.
- Un assistant IA qui répond uniquement à partir du contenu du site.
- Un référencement complet (metadata, hreflang, sitemap, images de partage, JSON-LD) et une mesure d'audience Umami sans cookies.
- Lighthouse ≥ 95 dans les 4 catégories sur les pages principales, et le niveau WCAG 2.2 AA.
- Une mise en ligne automatique, avec retour arrière, sur le VPS existant.

### Non-objectifs (pour cette version)

- Pas de CMS ni d'interface d'administration : le contenu vit dans des fichiers versionnés.
- Pas d'article de blog : aucun contenu n'est écrit à la place d'Yvan.
- Pas d'envoi depuis `contact@yvaltt.com`. C'est prévu plus tard, sans changement de code.
- Pas de canal WhatsApp, pas d'environnement de préproduction, pas d'Uptime Kuma.
- Pas de page « Mentions légales » séparée : la mention RGPD des maquettes reste sous le formulaire.

### Anti-objectifs (c'est un échec même si tout fonctionne)

- Une information inventée : client, chiffre, date, diplôme, résultat, auteur, résumé ou traduction.
- Un « [à préciser] » ou un emplacement visible sur le site en ligne.
- Une panne de n8n ou de dlmm, ou une configuration Caddy cassée pendant la mise en ligne.
- Un secret (mot de passe Gmail, clé OpenAI, clé secrète Turnstile) dans le dépôt, dans les journaux ou dans le JavaScript envoyé au navigateur.
- Un assistant qui invente, sort du sujet, révèle ses consignes ou donne une donnée personnelle non publiée sur le site.
- Un écart visible avec les maquettes que ce document ne justifie pas.
- Une animation qui ignore `prefers-reduced-motion`.

## 3. Contraintes

- **VPS** : Contabo, Ubuntu 24.04, 6 CPU, 11 Go de RAM. Il héberge déjà :
  - Caddy dans Docker (`/opt/caddy`, Caddyfile dans `/opt/caddy/conf`, réseau Docker partagé `web`) ;
  - n8n et son Postgres (`/opt/n8n`) ;
  - dlmm-agent en test et en prod (`/opt/dlmm-agent`).
- Caddy obtient lui-même les certificats Let's Encrypt. Le DNS de `yvaltt.com` et `*.yvaltt.com` pointe déjà vers le VPS (Cloudflare, nuage gris).
- `ufw` n'ouvre que les ports 22, 80 et 443. Un port publié par Docker contourne `ufw`, donc aucun conteneur ne publie de port : tout passe par le réseau `web`.
- La clé SSH d'Yvan est protégée par une phrase de passe. Avant toute opération sur le VPS, Yvan lance `ssh-add` dans son propre terminal.
- Outils locaux : Node 24, npm 11, Docker 29, gh 2.45.
- Versions publiées au 2026-12-04 : Next.js 16.5, React 19.3, next-intl 4.16, Tailwind CSS 4.3, Motion 14, Zod 4, Nodemailer 10, openai 7, Playwright 1.65, @lhci/cli 0.16.
- Les maquettes dépendent du moteur de l'éditeur Design (`support.js`, `<x-dc>`, `DCLogic`). Ce sont des spécifications, pas du code réutilisable tel quel.
- **Adresse de contact (décision d'Yvan, 2026-12-04)** : tant que `contact@yvaltt.com` ne reçoit pas de courrier, le site affiche et utilise `yvantchoutouo13@gmail.com`.
  - Cela vaut pour la carte de contact, la mention RGPD, le formulaire sans SMTP et les e-mails.
  - L'adresse vient d'un seul réglage du profil (`contactEmail`). L'adresse professionnelle est un second réglage (`proEmail`), traité comme une valeur manquante pour l'instant.
  - Quand Yvan l'aura configurée, il suffira de remplir `proEmail` : la carte de contact retrouvera ses deux adresses, comme dans les maquettes.

## 4. Approches envisagées

| Approche | Avantages | Inconvénients | Décision |
|---|---|---|---|
| Reprendre le HTML des maquettes | rapide | dépend du moteur de l'éditeur, inutilisable hors de Claude | écartée |
| Site statique servi par Caddy, formulaire par un webhook n8n | léger, pas de serveur Node | l'assistant a besoin d'un serveur ; on perd les images de partage générées et la redirection de langue côté serveur ; s'écarte du plan | écartée |
| Plan d'`IMPLEMENTATION.md` adapté au VPS existant | stack déjà choisie, tout le périmètre couvert ; réutilise Caddy et la méthode de déploiement de dlmm | un conteneur Node à maintenir | **retenue** |

## 5. Décisions

### 5.1 Contenus manquants : masqués en ligne (choix B d'Yvan)

- Dans les fichiers de contenu, une valeur inconnue s'écrit `missing('[à préciser]')` en français et `missing('[to be confirmed]')` en anglais, jamais avec une valeur plausible.
  - Exemple : les dates du parcours que la version française affiche « 2025 » faute de mieux deviennent `missing`.
- Un interrupteur `SHOW_PLACEHOLDERS` décide du rendu. Il vaut vrai en développement et faux par défaut au build de production.
  - **Vrai** : la valeur s'affiche telle quelle, avec le style des maquettes, pour qu'Yvan voie ce qui reste à remplir.
  - **Faux** :
    - le champ disparaît ;
    - une section dont tout le contenu manque disparaît ;
    - un élément de liste sans titre disparaît ;
    - un filtre qui ne trouve plus rien disparaît.
- Cas réglés à l'avance :
  - **Blog** : sans article publié, la page garde sa mise en page et affiche « Premiers articles bientôt » (« First articles coming soon »).
    - Les cartes d'emplacement des maquettes n'apparaissent qu'avec `SHOW_PLACEHOLDERS`.
    - Un article d'exemple en brouillon montre le modèle d'article en local. Il n'est ni construit ni listé en production, ni dans le sitemap.
  - **Captures manquantes** : la tuile à motif de la maquette reste, sans le texte « [Capture à venir] ».
  - **CV et Google Scholar** : les boutons et liens restent masqués tant que le fichier (`public/cv/…`) ou l'URL n'existe pas. Cela vaut pour « Télécharger le CV » dans la présentation, pour le footer et pour la page À propos.
  - **Troisième article** (« [Titre à préciser] ») : masqué en ligne. Le filtre « En préparation » l'est aussi s'il devient vide.
  - **« Lire l'article » → « Bientôt disponible »** quand il n'y a pas de lien : c'est un état prévu par la maquette, il reste.
- `npm run content:todo` liste tout ce qui manque encore (fichier, champ, langue). C'est la liste de travail d'Yvan.

### 5.2 Fidélité aux maquettes

- Chaque plan devient des composants React. Les couleurs, typographies, espacements, rayons, ombres, animations et textes sont repris tels quels.
- Tailwind CSS 4 porte les jetons de la charte en variables CSS (`@theme`), pour le thème sombre et le thème clair (attribut `data-theme` sur `<html>`).
- Les effets complexes gardent une CSS dédiée, rangée par composant : halos de la veilleuse, orbite de la photo, logo Y en 3D, graphe, avatar.
- Points de rupture repris des maquettes :
  - le bouton « Me contacter » disparaît sous 1200 px ;
  - le menu passe en panneau sous 1024 px ;
  - la mise en page mobile est vérifiée à 390 px.
- **Thème** : sombre par défaut. Le choix est mémorisé dans `localStorage` et appliqué par un petit script en tête de page, avant le premier rendu, pour éviter tout flash.
- **Icônes** : le sprite SVG des maquettes (logos des technologies et icônes d'interface) devient un seul fichier statique.
- **Polices**, auto-hébergées avec `next/font` :
  - Space Grotesk (500, 600, 700) ;
  - Inter (400, 500, 600) ;
  - JetBrains Mono (400), pour le bloc de code de l'article.
- **Contrôle** : pour chaque page, captures côte à côte de la maquette et du site, à 1440 et à 390 px, dans les deux thèmes.

### 5.3 Adresses et langues

- Les adresses sont exactement celles d'`IMPLEMENTATION.md` §4 :
  - next-intl avec des `pathnames` localisés ;
  - locale par défaut `fr`, choix mémorisé dans un cookie ;
  - `hreflang` fr, en et x-default, plus une adresse canonique.
- Ancres de l'accueil, reprises des maquettes :
  - `#travaux` : projets phares ;
  - `#competences` ;
  - `#relations` : graphe ;
  - `#services` ;
  - `#travailler` : contact.
- Destinations du lien « Contact » de l'en-tête, comme dans les maquettes :
  - sur l'accueil : `#travailler` ;
  - sur À propos : `#contact` ;
  - ailleurs : `/fr/a-propos#contact`.
- Le logo ramène toujours à l'accueil.
- **Projets** :
  - adresses `/fr/projets/[slug]` et `/en/projects/[slug]`, avec le même slug dans les deux langues ;
  - `kg-builder`, `goo-ai` et `solvilo` ont l'étude de cas complète, dans cet ordre de lecture ;
  - les 13 autres projets ont une page légère sur le même modèle, sans les sections vides ;
  - ces pages servent aussi de sources aux réponses de l'assistant.
- Toutes les pages sont générées statiquement dans les deux langues. Seules les API sont dynamiques.

### 5.4 Contenus

- **Textes d'interface** : `messages/fr.json` et `messages/en.json` (next-intl).
- **Données structurées** : `content/*.ts`. Chaque entrée a ses champs `fr` et `en` et est validée par un schéma Zod. Un test fait échouer la CI si un contenu est invalide. Les fichiers couvrent :
  - le profil ;
  - les projets et les études de cas ;
  - le parcours et les formations ;
  - les publications ;
  - les services et les compétences ;
  - le graphe (nœuds, liens, domaines) ;
  - la base de l'assistant de démonstration.
- **Articles** : fichiers MDX dans `content/blog/{fr,en}/`, avec un en-tête (titre, résumé, date, thème, brouillon).
- Tout est extrait des objets des maquettes (`TXN`, `TXH`, `H_EN`, `N_EN`, `PJ_EN`, `CASES`, `AI_KB`…), sans réécriture. Une traduction absente des maquettes devient un `missing`, jamais une traduction inventée.
- **Médias** : la photo d'Yvan et les captures de Kagoo et Solvilo (fournies avec le canevas) passent par `next/image` (AVIF/WebP).

### 5.5 Formulaire de contact

- **Côté navigateur** : champs, règles et messages d'erreur des maquettes.
  - Champs : nom, e-mail, sujet (liste), message (10 à 500 caractères), consentement.
  - Résumé d'erreurs qui reçoit le focus, `aria-invalid` et `aria-describedby`.
- **`POST /api/contact`**, comme dans `IMPLEMENTATION.md` §6 :
  - validation Zod ;
  - champ piège ;
  - Turnstile ;
  - au plus 5 envois par heure et par IP, comptés en mémoire du conteneur ;
  - deux e-mails par SMTP Gmail selon le plan `Emails.dc.html`, en HTML et en texte brut, avec `Reply-To` = l'adresse du visiteur ;
  - réponses `200 {ok}`, `400 {errors}` ou `429`, sans jamais le détail d'une erreur SMTP.
- **Sans configuration SMTP** : le serveur répond `503` et le formulaire propose d'écrire directement à l'adresse de contact du profil.
- **Sans clés Turnstile** : pas de widget. Le champ piège et la limite d'envois restent actifs.
- L'adresse IP vient de l'en-tête `X-Forwarded-For` posé par Caddy, le seul proxy de confiance.

### 5.6 Assistant IA

- Le widget, l'avatar à 4 états, le panneau, les suggestions, la mention et l'accessibilité suivent `Assistant.dc.html` et `IMPLEMENTATION.md` §8.
- **`POST /api/assistant`** :
  - entrée : `{ question (300 caractères au plus), locale, history (6 tours au plus) }` ;
  - sortie : un flux NDJSON (`delta`, puis `sources`, puis `done`).
- **Recherche** :
  - les contenus FR et EN sont découpés en extraits ;
  - leurs embeddings sont calculés au premier appel, puis gardés en mémoire ;
  - la similarité cosinus retient les 5 meilleurs extraits ;
  - `scripts/assistant-index.ts` permet d'inspecter l'index en local.
- **Écart avec le plan**, qui calcule l'index au build : ici, la clé OpenAI reste uniquement dans l'environnement d'exécution, et l'index correspond toujours au contenu déployé.
- **Génération** : OpenAI en flux, uniquement à partir des extraits, dans la langue de la page et selon les consignes du plan (§8). Les modèles sont lus dans `OPENAI_MODEL` et `OPENAI_EMBEDDING_MODEL`.
- **Limites** :
  - `ASSISTANT_DAILY_LIMIT` messages par visiteur et par jour (IP hachée avec un sel, plus un cookie) ;
  - délai maximal de 20 s ;
  - plafond de dépense réglé côté OpenAI.
- **Sans clé OpenAI** : l'assistant répond avec la base de mots-clés des maquettes (`AI_KB`), écrite à partir des vraies informations d'Yvan, dans le même format.
- **Journaux** : aucune question ni réponse n'est enregistrée, seulement des compteurs (questions, refus, erreurs). La durée de conservation, laissée ouverte par le plan, n'a donc plus d'objet.

### 5.7 Référencement et partage

Repris tel quel d'`IMPLEMENTATION.md` §9 :

- `generateMetadata` par page et par langue ;
- images de partage 1200 × 630 générées avec `next/og` d'après `ShareImages.dc.html` (accueil, étude de cas, article) ;
- `sitemap.xml` avec les alternates, et `robots.txt` ;
- JSON-LD `Person`, `ScholarlyArticle`, `BlogPosting` et `BreadcrumbList`.

Le JavaScript du graphe n'est chargé que lorsque sa section approche de l'écran.

### 5.8 Mesure d'audience

- Umami est auto-hébergé sur `stats.yvaltt.com`, sans cookies.
- Son script n'est inséré que si l'identifiant du site est défini.
- On suit les événements d'`IMPLEMENTATION.md` §10, sans aucun texte saisi par le visiteur.

### 5.9 Accessibilité et animations

Repris tel quel d'`IMPLEMENTATION.md` §11 :

- contrastes vérifiés, et orange foncé `#A64A0C` pour le texte en thème clair ;
- graphe utilisable au clavier ;
- dialogues avec piège de focus, fermeture par Échap et retour du focus ;
- formulaire accessible ;
- toutes les animations coupées sous `prefers-reduced-motion`.

### 5.10 Qualité et tests

- ESLint et TypeScript strict.
- **Vitest** couvre :
  - la validation ;
  - les limites d'envoi et de messages ;
  - la recherche de l'assistant ;
  - les gabarits d'e-mails ;
  - les contenus ;
  - la correspondance des adresses FR/EN.
- **Playwright** couvre :
  - le changement de langue sur la même page ;
  - le thème ;
  - les filtres et le compteur des projets ;
  - la fenêtre « Détails » (focus, Échap) ;
  - le formulaire (erreurs, envoi réussi) ;
  - l'assistant (ouverture, Échap, réponse) ;
  - la navigation entre les études de cas ;
  - la page 404 ;
  - un contrôle axe sur chaque page.
- **Lighthouse CI** : seuil de 0,95 dans les 4 catégories sur l'accueil, les projets, une étude de cas, À propos et Publications.
- Tous ces contrôles tournent en local et dans GitHub Actions.

### 5.11 Mise en ligne sur le VPS

- **Image Docker** : Next.js en `output: 'standalone'`, Node 24, utilisateur non root, et `GET /api/health` pour la santé.
- **Valeurs publiques et secrets** :
  - les valeurs publiques (URL du site, clé de site Turnstile, identifiant et adresse du script Umami) sont injectées au build, car les pages sont statiques ;
  - les secrets ne sont lus qu'à l'exécution.
- **Déploiement** : calqué sur dlmm-agent, en plus simple.
  - Un seul environnement, la prod, déclenché par un push sur `main` après les tests.
  - Une clé SSH dédiée, à commande forcée, ne peut lancer que `/opt/portfolio/bin/deploy.sh`.
  - Le VPS récupère le code depuis GitHub avec une clé de déploiement en lecture seule. Cela marche que le dépôt soit public ou privé.
  - Le VPS construit l'image, bascule, contrôle la santé et revient tout seul à la version précédente en cas d'échec.
  - Le journal de chaque déploiement va dans `/opt/portfolio/logs/`.
  - Le script et ses tests sont versionnés dans `deploy/vps/`.
- **Écart avec le plan**, qui passe par GHCR : pas de registre ni de jeton à gérer, secrets uniquement sur le VPS, et une méthode déjà éprouvée sur ce serveur.
- **Conteneur** : `portfolio-web`, sur le réseau `web`, sans port publié. Ses secrets sont dans `/opt/portfolio/prod/web.env` (root, droits 600).
- **Caddy existant** :
  - le bloc `yvaltt.com` passe de la page d'attente à `reverse_proxy portfolio-web:3000`, avec un en-tête HSTS ;
  - `www` reste redirigé vers l'apex ;
  - un nouveau bloc sert `stats.yvaltt.com` ;
  - le Caddyfile est sauvegardé avant modification, puis rechargé à chaud ;
  - n8n et dlmm sont vérifiés après le rechargement.
- **Umami** : dans `/opt/umami`, avec Umami et Postgres sur un réseau interne, et seulement Umami sur `web`.
  - Le mot de passe administrateur est changé dès l'installation.
  - Postgres est sauvegardé chaque jour, avec 14 jours conservés.
- La bascule de yvaltt.com vers le nouveau site ne se fait qu'avec l'accord explicite d'Yvan, donné au moment de la faire.

### 5.12 Dépôt

- Le projet local est `~/Documents/Projects/yvaltt-portfolio`, versionné avec git. Le travail se fait sur la branche `dev`, avec un commit à chaque étape.
- `main` est la branche déployée.
- La documentation, les commentaires et les messages de commit sont en français, comme dans les autres projets d'Yvan. Les noms dans le code restent en anglais.
- Rien n'est envoyé sur GitHub sans l'accord d'Yvan. Le nom et la visibilité du dépôt se décident à ce moment-là.

## 6. Laissé à l'appréciation de l'implémentation

- Le découpage exact des composants, l'organisation de la CSS, la bibliothèque MDX et le réglage fin de la politique de sécurité du contenu (CSP).
- Les ajustements qu'imposent les versions récentes, par exemple le fichier `proxy.ts` de Next.js 16 pour next-intl.
- Les pages 404 et d'erreur, absentes des maquettes : dans le style du site, avec l'en-tête, le footer et des liens vers les pages principales, en FR et en EN.
- Le favicon et les icônes d'application, tirés du logo Y à facettes.

## 7. À fournir ou à décider par Yvan, plus tard

- **Au moment de la mise en ligne** :
  - le nom et la visibilité du dépôt GitHub ;
  - le mot de passe d'application Gmail ;
  - une clé OpenAI dédiée (projet séparé avec plafond) et le choix des deux modèles ;
  - les clés Turnstile ;
  - plus tard, le routage de `contact@yvaltt.com` vers Gmail (Cloudflare Email Routing), puis `proEmail` à remplir.
- **Contenus** : la liste que produit `npm run content:todo`.
  - les captures d'écran des projets ;
  - le CV en PDF, en français et en anglais ;
  - le lien Google Scholar ;
  - les DOI ou liens HAL, les auteurs et les résumés des articles ;
  - les rôles et les dates manquants ;
  - les enseignements des études de cas ;
  - les articles du blog.

## 8. Ordre de travail

1. Socle : Next.js, Tailwind et jetons de la charte, next-intl, thème, polices, icônes, en-tête, footer, retour en haut.
2. Contenus typés FR/EN extraits des maquettes, mécanisme `missing` et `content:todo`.
3. Pages :
   - l'accueil, avec le graphe et la veilleuse ;
   - Projets et la fenêtre « Détails » ;
   - À propos ;
   - les études de cas et les pages légères ;
   - Publications ;
   - le blog et le modèle d'article.
4. Formulaire de contact et e-mails.
5. Référencement : metadata, hreflang, sitemap, images de partage, JSON-LD.
6. Assistant : widget, avatar, API, recherche et mode démonstration.
7. Docker, scripts de déploiement et leurs tests, GitHub Actions, Umami.
8. Audit :
   - Lighthouse ;
   - clavier et lecteur d'écran ;
   - mobile ;
   - thème clair ;
   - comparaison avec les maquettes.
9. Mise en ligne, avec l'accord d'Yvan.
