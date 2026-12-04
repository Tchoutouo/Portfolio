# Site : socle, contenus et pages — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objectif :** produire le site bilingue statique (FR par défaut, EN) fidèle aux maquettes. Ce plan couvre le socle, les contenus typés et les 7 modèles de pages. Le formulaire, l'assistant, le référencement et la mise en ligne font l'objet de plans suivants.

**Architecture :**
- Next.js App Router, avec next-intl et des `pathnames` localisés. Les chemins internes sont en français, comme dans `IMPLEMENTATION.md` §3.
- Le contenu vit dans `content/*.ts`, est validé par Zod et résolu côté serveur. Une valeur `missing()` devient son texte d'emplacement ou `null`, selon `SHOW_PLACEHOLDERS`.
- Les composants clients ne reçoivent que des données déjà résolues.
- Le balisage des maquettes est converti en JSX et en classes Tailwind par un convertisseur jetable (scratchpad), puis découpé à la main en composants.
- La CSS dédiée des maquettes (`yv-*`) est portée dans `@layer components`, ce qui garde la même priorité que dans les maquettes :
  - une règle `!important` l'emporte sur les utilitaires, comme sur un style en ligne ;
  - une règle normale cède, comme dans les maquettes.

**Stack :** Next.js 16.5, React 19.3, TypeScript 6.0 (strict), Tailwind CSS 4.3, next-intl 4.16, Zod 4, next-mdx-remote 6, Vitest 5, Playwright 1.65 avec @axe-core/playwright, ESLint 9 avec eslint-config-next 16.5. Node 24, npm.

**Spec :** `docs/superpowers/specs/2026-12-04-portfolio-yvaltt-design.md` (§5.1 à §5.4, §5.9, §5.10, §6 et §8, étapes 1 à 3).

## Contraintes globales

- Versions :
  - Next.js 16.5, React 19.3, next-intl 4.16, Tailwind CSS 4.3, Zod 4, Vitest 5, Playwright 1.65 ;
  - TypeScript 6.0, car typescript-eslint exige une version inférieure à 6.1 ;
  - ESLint 9, car les plugins d'eslint-config-next ne suivent pas encore ESLint 10.
- Pas de Motion : les animations des maquettes sont en CSS, et un petit `IntersectionObserver` suffit pour les apparitions au défilement.
- Langues :
  - `fr` par défaut et `en` en second ;
  - adresses d'`IMPLEMENTATION.md` §4 ;
  - même slug de projet dans les deux langues ;
  - la locale est mémorisée dans le cookie `NEXT_LOCALE`.
- Une valeur inconnue s'écrit `missing('[à préciser]')` en français et `missing('[to be confirmed]')` en anglais.
  - Si l'une des deux langues de la maquette montre un emplacement, le champ est `missing` dans les deux.
  - Une traduction absente des maquettes devient un `missing`.
- `SHOW_PLACEHOLDERS` vaut `true` en développement et `false` par défaut au build de production. La variable d'environnement `SHOW_PLACEHOLDERS=true|false` force la valeur.
- `contactEmail` vaut `yvantchoutouo13@gmail.com`. `proEmail` est `missing`.
- Thème :
  - sombre par défaut ;
  - choix mémorisé dans `localStorage` sous la clé `yv-theme` ;
  - appliqué à `<html data-theme>` par un script en tête de page, avant le premier rendu.
- Points de rupture :
  - le bouton « Me contacter » est masqué sous 1200 px ;
  - le menu passe en panneau sous 1024 px ;
  - la mise en page mobile est vérifiée à 390 px.
- Polices, via `next/font/google` : Space Grotesk (500, 600, 700), Inter (400, 500, 600) et JetBrains Mono (400).
- Toutes les animations, la physique du graphe comprise, s'arrêtent sous `prefers-reduced-motion: reduce`.
- En thème clair, l'orange du texte est `#A64A0C`. Jamais `#F47721` en texte sur fond clair.
- Le contenu reste visible sans JavaScript : l'état caché des apparitions ne s'applique que sous `html.js`.
- Aucun secret dans le dépôt : `.env*` est ignoré, sauf `.env.example`.
- La documentation, les commentaires et les messages de commit sont en français. Les identifiants du code sont en anglais.
- Le travail se fait sur la branche `dev`, avec un commit par tâche. Rien n'est poussé sur GitHub.
- Toutes les pages sont générées statiquement dans les deux langues (`generateStaticParams`, `dynamicParams = false`). Seules les API sont dynamiques.

## Points d'attention pour la revue

1. **Un emplacement qui fuit en production**, par exemple une chaîne « [à préciser] » écrite sans `missing()`. Attendu : aucun texte entre crochets dans le texte visible d'une page du build de production (tâche 4 pour le garde-fou de contenu, tâche 15 pour le contrôle e2e).
2. **Une page vue sans JavaScript ou avant l'hydratation.** Attendu : les cartes et les sections restent visibles, puisque `yv-rv` ne masque rien sans `html.js` (tâche 7).
3. **Un écran de 390 px.** Attendu : aucun défilement horizontal, sur aucune page (tâche 15).
4. **`prefers-reduced-motion: reduce`.** Attendu : aucune animation CSS en cours et des nœuds du graphe immobiles (tâches 7 et 9).
5. **Un changement de langue sur une page de projet ou une page avec ancre.** Attendu : la même page dans l'autre langue, avec le même slug (tâche 6).

---

### Tâche 1 : socle du projet

**Fichiers :**
- Créer :
  - `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs` ;
  - `vitest.config.ts`, `playwright.config.ts` ;
  - `.gitignore`, `.env.example`, `README.md` ;
  - `src/app/api/health/route.ts`.
- Tester : `tests/unit/health.test.ts`.

**Interfaces :**
- Produit :
  - `GET /api/health` → `200 {"status":"ok"}` ;
  - les scripts npm `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:e2e` et `content:todo`. Le dernier est branché à la tâche 3.

- [ ] **Étape 1 : dépôt.** `git init -b dev`, puis commit des documents déjà écrits (`docs/`). La spec passe au statut « validé par Yvan le 2026-12-04 ».
- [ ] **Étape 2 : écrire le test qui échoue.**

```ts
// tests/unit/health.test.ts
import { GET } from '@/app/api/health/route';
it('répond ok', async () => {
  const res = await GET();
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ status: 'ok' });
});
```

- [ ] **Étape 3 : installer les dépendances.** Versions épinglées au minor (`~`).
  - Dépendances : `next`, `react`, `react-dom`, `next-intl`, `zod`, `next-mdx-remote`, `gray-matter`.
  - Dépendances de développement : `typescript@~6.0`, `@types/*`, `tailwindcss`, `@tailwindcss/postcss`, `eslint@^9`, `eslint-config-next`, `vitest`, `@playwright/test`, `@axe-core/playwright`, `tsx`.
  - Configuration :
    - `tsconfig` en mode `strict`, avec les alias `@/*` → `src/*` et `@content/*` → `content/*` ;
    - `next.config.ts` avec `output: 'standalone'`, `images.formats: ['image/avif','image/webp']` et le plugin next-intl ;
    - `vitest.config.ts` en environnement `node`, avec les mêmes alias.
  - `playwright.config.ts` :
    - un `webServer` qui lance `npm run build && npm run start -- -p 3100` ;
    - `baseURL` `http://localhost:3100` ;
    - deux projets : `desktop` (1440 × 900) et `mobile` (390 × 844).
  - `.gitignore` : `node_modules`, `.next`, `.env*`, `!.env.example`, `test-results`, `playwright-report`.
- [ ] **Étape 4 : implémenter `GET()`** dans `src/app/api/health/route.ts` (`Response.json`, `dynamic = 'force-dynamic'`).
- [ ] **Étape 5 : vérifier.** `npm test`, `npm run lint`, `npm run typecheck` et `npm run build` passent.
- [ ] **Étape 6 : commit.** `chore: socle Next.js 16, TypeScript strict, Vitest et Playwright`

### Tâche 2 : langues, mise en page racine, jetons, thème et polices

**Fichiers :**
- Créer :
  - `src/i18n/routing.ts`, `src/i18n/navigation.ts`, `src/i18n/request.ts`, `src/proxy.ts` ;
  - `messages/fr.json`, `messages/en.json` ;
  - `src/app/[locale]/layout.tsx`, `src/app/[locale]/page.tsx` (provisoire) ;
  - `src/app/globals.css`, `src/styles/base.css` (keyframes et règles `yv-*` communes) ;
  - `src/lib/theme.ts`, `src/components/layout/ThemeToggle.tsx`.
- Tester : `tests/unit/routing.test.ts`, `tests/unit/messages.test.ts`, `tests/e2e/theme.spec.ts`, `tests/e2e/locale.spec.ts`.

**Interfaces :**
- Produit :
  - `routing` (`defineRouting`) :
    - locales `['fr','en']` et `localePrefix: 'always'` ;
    - pathnames `'/'`, `'/projets'` (en `/projects`), `'/projets/[slug]'` (en `/projects/[slug]`), `'/recherche'` (en `/research`), `'/blog'`, `'/blog/[slug]'`, `'/a-propos'` (en `/about`) ;
    - `localeCookie: { name: 'NEXT_LOCALE', maxAge: 31536000 }`.
  - `Link`, `usePathname`, `useRouter`, `getPathname` (depuis `src/i18n/navigation.ts`) et `type Locale = 'fr' | 'en'`.
  - `THEME_STORAGE_KEY = 'yv-theme'` et `themeInitScript: string` (dans `src/lib/theme.ts`).
  - `<ThemeToggle />` : bouton rond de 42 px avec les icônes soleil et lune et l'`aria-label` de `tx.toLight` / `tx.toDark`.
  - Utilitaires Tailwind, via `@theme inline`, sur les variables de thème :
    - `bg`, `surface`, `surface2`, `fg`, `muted`, `border`, `field`, `link`, `focus`, `hair`, `line`, `accent`, `coin`, `ring`, `err` ;
    - les couleurs de marque `lime` #C6F15B, `orange` #F47721, `cyan` #00C9D8, `violet` #835CFF, `ink` #101B20 et `paper` #F5F7F2 ;
    - les polices `font-display`, `font-sans` et `font-mono`.

- [ ] **Étape 1 : écrire les tests qui échouent.**
  - `routing.test.ts` : chaque entrée de `routing.pathnames` donne une adresse `fr` et une adresse `en`. Elles valent, pour fr et pour en :
    - `/projets` et `/projects` ;
    - `/recherche` et `/research` ;
    - `/a-propos` et `/about` ;
    - `/blog` et `/blog`.
  - `messages.test.ts` : l'ensemble des clés de `fr.json` est égal à celui de `en.json`, en profondeur, et aucune valeur n'est vide.
  - `theme.spec.ts` :
    - le HTML initial de `/fr` porte `data-theme="dark"` ;
    - un clic sur le bouton de thème donne `data-theme="light"` ;
    - après rechargement, la page est toujours `light`, et le HTML initial reste `dark`, preuve que c'est le script qui applique le choix.
  - `locale.spec.ts` :
    - `/` avec `Accept-Language: en` redirige vers `/en` ;
    - sans en-tête, vers `/fr` ;
    - `/en/projets` redirige vers `/en/projects` ou répond 404 : une page n'est jamais servie sous deux adresses.
- [ ] **Étape 2 : lancer les tests.** `npm test` échoue : les modules sont introuvables.
- [ ] **Étape 3 : implémenter le routage.**
  - Routage d'après la documentation next-intl 4 pour Next 16. `proxy.ts` exporte `createMiddleware(routing)`, avec le matcher `'/((?!api|_next|.*\\..*).*)'`.
  - `layout.tsx` :
    - `generateStaticParams` sur les locales, puis `hasLocale` (sinon `notFound()`) et `setRequestLocale` ;
    - `<html lang={locale} data-theme="dark" suppressHydrationWarning>` ;
    - `<script dangerouslySetInnerHTML={{__html: themeInitScript}} />` en tête ;
    - les variables des polices sur `<html>` et `NextIntlClientProvider`.
  - `themeInitScript` lit `localStorage['yv-theme']` : il pose `light` ou `dark` dans `data-theme`, et `dark` sinon ou en cas d'erreur. Il ajoute aussi la classe `js` à `<html>`.
- [ ] **Étape 4 : porter les jetons.**
  - Les jetons sombre et clair de `Home.dc.html` (objet `t` de `renderVals`) deviennent des variables CSS sous `[data-theme="dark"]` et `[data-theme="light"]`. Les noms sont ceux du `style` de `.yv-root` : `--bg`, `--surface`, …, `--navHover`, plus `--navBg`, `--navPill`, `--navActive`, `--statBg`, `--tipBg`, `--tipFg`, `--dlgBg`, `--edge`, `--pulseHalo`, `--selShadow`, `--coinRing`, `--coinEdge`, `--used`, `--tech`, `--techFg`, `--hiEdge` et `--coinShadow`.
  - La CSS des maquettes (`<helmet><style>` de `Home.dc.html`) va dans `src/styles/*.css`, à l'intérieur de `@layer components`. Les `@keyframes` restent hors couche.
  - Le bloc `@media (prefers-reduced-motion: reduce)` coupe les animations.
- [ ] **Étape 5 : vérifier.** `npm test` passe, puis `npx playwright test theme locale` passe.
- [ ] **Étape 6 : commit.** `feat: langues FR/EN, jetons de la charte, thème sans flash et polices`

### Tâche 3 : modèle de contenu (`missing`, schémas, `content:todo`)

**Fichiers :**
- Créer : `src/lib/content/missing.ts`, `src/lib/content/schemas.ts`, `scripts/content-todo.ts`.
- Tester : `tests/unit/missing.test.ts`, `tests/unit/content-todo.test.ts`.

**Interfaces :**
- Produit, dans `missing.ts` :
  - `type Missing = { readonly kind: 'missing'; readonly placeholder: string }` et `type Text = string | Missing` ;
  - `type RichText = Text | Text[]`, une phrase faite de fragments joints par une espace ;
  - `missing(placeholder: string): Missing` et `isMissing(v: unknown): v is Missing` ;
  - `SHOW_PLACEHOLDERS: boolean` ;
  - `show(v: RichText | undefined, placeholders = SHOW_PLACEHOLDERS): string | null`.
    - En production, les fragments manquants sont retirés.
    - Si tous les fragments manquent, `show` renvoie `null`.
    - Les séparateurs qui précèdent un fragment manquant (« · ») font partie de ce fragment.
- Produit, dans `schemas.ts` :
  - `textSchema`, `richTextSchema` et `localized<T>(schema)`, qui donne `{ fr: T; en: T }` ;
  - les schémas des entités de la tâche 4.
- Produit : `collectMissing(value: unknown, path = ''): { path: string; placeholder: string }[]`.
- Produit : `npm run content:todo`, qui lance `tsx scripts/content-todo.ts`. Il affiche les valeurs manquantes groupées par fichier, chacune avec son chemin et sa langue, puis leur total. Le code de sortie est 0.

- [ ] **Étape 1 : écrire les tests qui échouent.**

```ts
const m = missing('[à préciser]');
expect(show('Laravel', false)).toBe('Laravel');
expect(show(m, true)).toBe('[à préciser]');
expect(show(m, false)).toBeNull();
expect(show(['Mise en ligne.', missing('[Infrastructure à préciser.]')], false)).toBe('Mise en ligne.');
expect(show(['Yvan Tchoutouo (co-auteur)', missing('· [autres auteurs]')], true)).toBe('Yvan Tchoutouo (co-auteur) · [autres auteurs]');
expect(show([missing('[a]'), missing('[b]')], false)).toBeNull();
expect(collectMissing({ fr: { role: m, tags: ['x', m] } })).toEqual([
  { path: 'fr.role', placeholder: '[à préciser]' }, { path: 'fr.tags.1', placeholder: '[à préciser]' }]);
```

  Dans `content-todo.test.ts`, la fonction `formatTodo(entries)` affiche `content/projects.ts`, puis `  fr.role : [à préciser]`, puis `Total : 1`.
- [ ] **Étape 2 : lancer les tests.** Ils échouent : les modules sont introuvables.
- [ ] **Étape 3 : implémenter.** `SHOW_PLACEHOLDERS` vaut `process.env.SHOW_PLACEHOLDERS === 'true'` si la variable est définie, sinon `process.env.NODE_ENV !== 'production'`. Le module n'est importé que côté serveur (`import 'server-only'` dans le résolveur de la tâche 4, pas dans `missing.ts`, que les tests importent).
- [ ] **Étape 4 : vérifier.** `npm test` passe.
- [ ] **Étape 5 : commit.** `feat: valeurs manquantes masquées en production et liste content:todo`

### Tâche 4 : contenus extraits des maquettes

**Fichiers :**
- Créer :
  - `content/profile.ts`, `content/projects.ts`, `content/case-studies.ts`, `content/career.ts` (parcours et formations) ;
  - `content/publications.ts`, `content/services.ts`, `content/skills.ts`, `content/graph.ts`, `content/home.ts` (présentation et veilleuse) ;
  - `content/blog-placeholders.ts`, `content/index.ts` ;
  - `src/lib/content/resolve.ts`.
- Modifier : `messages/fr.json`, `messages/en.json`, pour tous les textes d'interface (`tx`, `TXN`, `TXH`).
- Tester : `tests/unit/content.test.ts`.

**Interfaces :**
- Produit, dans `content/` :
  - `projects: Project[]` (16), `caseStudies: CaseStudy[]` (3), `research: TimelineEntry[]`, `experience: TimelineEntry[]`, `education: Education[]` ;
  - `publications: Publication[]`, `services`, `skills`, `graph`, `profile`, `home`.
- Les types sont dérivés des schémas Zod. Les champs partagés sont à la racine (`slug`, `category`, `accent`, `team`, `cover`, `stack`, `links`, `featured`), et les champs de langue sous `fr` et `en`.
- `Project.slug` est le titre français slugifié :
  - `kagoo-os`, `goo-ai`, `onboarding-kagoo`, `utecq-academy`, `solvilo`, `kg-builder` ;
  - `agent-dms`, `bailleurnet`, `experience-patient`, `feexpay`, `smarteventai`, `forensicai-v9` ;
  - `bizen`, `gtsrb-cnn`, `ontologie-erp-kagoo`, `evcharginggis`.
- `Project.cover` vaut `{ type: 'image', image: 'kagoo' | 'solvilo' }` ou `{ type: 'motif', motif: 'graph' | 'blocks' | 'vision', transform: string }`.
- `ProjectLink.kind` vaut `'site' | 'code' | 'codeBack' | 'codeFront' | 'caseStudy'`. Le libellé vient des messages.
- `StackItem` vaut `{ label: string; icon?: string; monogram?: string; pill?: boolean }`.
- Les étapes et les nœuds d'architecture ont un `tone` parmi `'plain' | 'data' | 'ai' | 'app'`, avec ces couleurs :
  - `plain` : transparent ;
  - `data` : #00C9D8 ;
  - `ai` : #C6F15B ;
  - `app` : #F47721.
- Produit, dans `resolve.ts` (`server-only`) :
  - `getProjects(locale)`, `getProject(locale, slug)`, `getCaseStudy(locale, slug)`, `getCareer(locale)` ;
  - `getPublications(locale)`, `getHome(locale)`, `getProfile(locale)`.
  - Chacune renvoie des objets où chaque `Text` est devenu `string | null` grâce à `show`. Les éléments de liste dont le titre est `null` sont retirés.

- [ ] **Étape 1 : écrire les tests qui échouent** (`content.test.ts`).
  - Chaque export de `content/index.ts` passe son schéma (`schema.parse`).
  - Il y a 16 projets, avec des slugs uniques qui respectent `/^[a-z0-9-]+$/`.
  - Les projets phares, triés par ordre, sont `[kagoo-os:2, goo-ai:1, onboarding-kagoo:1, utecq-academy:1, solvilo:2]` (slug et largeur).
  - Le nombre de projets par catégorie est : tous 16, ia 7, saas 3, web 4, data 2.
  - Les études de cas sont `kg-builder`, `goo-ai` et `solvilo`. Chacune pointe vers la suivante, de `kg-builder` à `goo-ai`, puis à `solvilo`, puis de nouveau à `kg-builder`.
  - Le profil a `profile.contactEmail === 'yvantchoutouo13@gmail.com'` et `isMissing(profile.proEmail)`.
  - **Garde-fou** : en parcourant tout le contenu hors `Missing`, aucune chaîne ne correspond à `/\[[^\]]+\]/`.
  - Le parcours compte 7 entrées de recherche et 6 d'expérience, et les formations 4.
  - Il y a 3 publications. Le statut `preparation` a un titre `missing`.
- [ ] **Étape 2 : lancer les tests.** Ils échouent.
- [ ] **Étape 3 : générer les fichiers.**
  - Un script jetable (scratchpad) lit les JSON extraits des maquettes (`fr`, `en`, `instance`) et écrit `content/*.ts`.
  - Tout texte entre crochets d'une langue devient `missing(...)`. Les fragments en fin de phrase deviennent des `RichText`.
  - Les dates du parcours que l'anglais montre comme `[year]` deviennent `missing` dans les deux langues.
  - Les BibTeX qui contiennent `[Auteurs]` deviennent `missing` : le bouton « Citer » est donc masqué en production.
  - Les fonctions `errSum` et `sent` deviennent des messages ICU :
    - `"Vérifiez {count, plural, one {1 champ} other {# champs}} : {list}."` ;
    - `"Merci {name}. Votre message ({subject}) est bien parti ; la réponse arrivera à {email}."`.
  - `fLegal` reçoit `{email}` à la place de `contact@yvaltt.com`.
  - Ensuite, relecture à la main et mise en forme.
- [ ] **Étape 4 : contrôle de fidélité (jetable).** Chaque chaîne FR et EN des maquettes, hors emplacements, se retrouve dans `content/` ou dans `messages/`. Les écarts sont corrigés.
- [ ] **Étape 5 : vérifier.** `npm test` passe et `npm run content:todo` affiche la liste.
- [ ] **Étape 6 : commit.** `feat: contenus FR/EN extraits des maquettes, validés par Zod`

### Tâche 5 : icônes, logo et composants de base

**Fichiers :**
- Créer :
  - `public/icons.svg`, le sprite des maquettes (`<symbol id="yv-i-…">`) réuni en un fichier ;
  - `src/lib/icons.ts` (généré) ;
  - `src/components/ui/Icon.tsx`, `src/components/ui/LogoY.tsx`, `src/components/ui/SectionTitle.tsx` ;
  - `src/app/icon.svg`, le favicon tiré du logo Y (choix laissé à l'implémentation par la spec, §6).
- Tester : `tests/unit/icons.test.ts`.

**Interfaces :**
- Produit :
  - `ICON_NAMES` (`as const`) et `type IconName` ;
  - `<Icon name size? className? />` → `<svg aria-hidden><use href="/icons.svg#yv-i-{name}"/></svg>` ;
  - `<LogoY size />`, le Y à facettes de l'en-tête ;
  - `<SectionTitle id? title intro? />`, le motif `.yv-ht` : ligne `yv-hl` et `h2`.

- [ ] **Étape 1 : écrire le test qui échoue.** Chaque `icon` utilisé dans `content/` (pile technique, compétences, graphe) appartient à `ICON_NAMES`, et chaque nom de `ICON_NAMES` a un `<symbol>` dans `public/icons.svg`.
- [ ] **Étape 2 : lancer le test.** Il échoue.
- [ ] **Étape 3 : implémenter.** Extraction du sprite par un script jetable, puis composants.
- [ ] **Étape 4 : vérifier.** `npm test` passe.
- [ ] **Étape 5 : commit.** `feat: sprite d'icônes, logo Y et titres de section`

### Tâche 6 : en-tête, footer et retour en haut

**Fichiers :**
- Créer :
  - `src/lib/nav.ts` ;
  - `src/components/layout/Header.tsx`, `NavLinks.tsx`, `LanguageSwitch.tsx`, `MobileMenu.tsx`, `Footer.tsx`, `BackToTop.tsx` ;
  - `src/styles/layout.css`.
- Modifier : `src/app/[locale]/layout.tsx`.
- Tester : `tests/unit/nav.test.ts`, `tests/e2e/layout.spec.ts`.

**Interfaces :**
- Produit :
  - `type PageId = 'home' | 'projects' | 'project' | 'research' | 'blog' | 'article' | 'about' | 'other'` ;
  - `getNavItems(page: PageId): { key: string; href: Href; current: boolean }[]`, avec 7 entrées dans l'ordre Projets, Compétences, Services, Recherche, Blog, À propos et Contact ;
  - `getContactHref(page: PageId): Href`.
- `<Header page />` :
  - côté client pour le menu, le thème et la langue ;
  - `<LanguageSwitch />` montre des liens vers la même page dans l'autre langue (`Link` avec `locale`), avec `lang`, `hrefLang` et `aria-current` sur la langue active.
- `<Footer />` est un composant serveur.
- `<BackToTop />` apparaît après 640 px de défilement, avec l'anneau `--p` de 0 à 1.

- [ ] **Étape 1 : écrire les tests qui échouent.**
  - `nav.test.ts` :
    - sur l'accueil, Compétences mène à `/#competences`, Services à `/#services` et Contact à `#travailler` ;
    - sur À propos, Contact mène à `#contact` et `current` est vrai sur À propos ;
    - sur un projet, Contact mène à `/a-propos#contact` et `current` est vrai sur Projets ;
    - sur un article, `current` est vrai sur Blog.
  - `layout.spec.ts` (desktop) :
    - sur `/fr/projets/kg-builder`, un clic sur EN mène à `/en/projects/kg-builder` ;
    - le lien actif porte `aria-current="page"` ;
    - après un défilement de 700 px, le bouton de retour en haut est visible, et un clic ramène `scrollY` à 0.
  - `layout.spec.ts` (mobile) :
    - le bouton Menu a `aria-expanded="false"` ;
    - un clic ouvre le panneau `#yv-menu` ;
    - Échap le ferme et rend le focus au bouton.
- [ ] **Étape 2 : lancer les tests.** Ils échouent.
- [ ] **Étape 3 : implémenter.**
  - Le balisage vient de `Home.dc.html` : en-tête (lignes 244-279), footer (661-692) et retour en haut (765-768), convertis puis branchés sur les messages.
  - Le CV et Google Scholar sont masqués tant que le fichier `public/cv/…` ou l'URL n'existe pas.
  - Le footer garde ses couleurs fixes (sombre dans les deux thèmes), comme dans la maquette.
- [ ] **Étape 4 : vérifier.** `npm test` passe, puis `npx playwright test layout` passe.
- [ ] **Étape 5 : commit.** `feat: en-tête, menu mobile, footer et retour en haut`

### Tâche 7 : accueil (présentation, veilleuse, projets phares, fenêtre « Détails »)

**Fichiers :**
- Créer :
  - `src/app/[locale]/page.tsx` ;
  - `src/components/home/Hero.tsx`, `src/components/home/Stats.tsx` ;
  - `src/components/projects/ProjectCard.tsx`, `ProjectCover.tsx`, `ProjectDialog.tsx`, `FeaturedProjects.tsx` ;
  - `src/components/ui/Reveal.tsx` ;
  - `src/styles/home.css`, `src/styles/projects.css` ;
  - `src/assets/yvan-photo.jpg`, `kagoo.jpg`, `solvilo.jpg`.
- Tester : `tests/e2e/home.spec.ts`.

**Interfaces :**
- Consomme : `getHome`, `getProjects` et `getProfile` (tâche 4), `Icon` (tâche 5), `Header` (tâche 6).
- Produit :
  - `<ProjectCard project onDetails? />` et `<ProjectCover cover accent />` ;
  - `<ProjectDialog project open onClose />`, en `<dialog>` natif avec `showModal()`. Échap ferme la fenêtre et le focus revient au déclencheur. Il est réutilisé à la tâche 10.
  - `<Reveal>` : il ajoute `yv-in` à l'entrée dans l'écran. La classe `yv-rv` ne masque le contenu que sous `html.js`.

- [ ] **Étape 1 : écrire les tests qui échouent** (`home.spec.ts`).
  - `/fr` a un `h1` qui contient le texte de la présentation (`heroWords`).
  - La section `#travaux` contient 5 cartes, dans l'ordre Kagoo OS, GOO AI, Onboarding Kagoo, UTECQ Academy et Solvilo.
  - « Détails » de GOO AI ouvre une fenêtre `role=dialog`. Le focus est à l'intérieur, Échap la ferme et le focus revient au bouton.
  - Avec `javaScriptEnabled: false`, la première carte a une opacité calculée de 1.
  - Avec `reducedMotion: 'reduce'`, `document.getAnimations().length` vaut 0 après le chargement.
- [ ] **Étape 2 : lancer les tests.** Ils échouent.
- [ ] **Étape 3 : implémenter.**
  - Le balisage vient de `Home.dc.html` :
    - présentation (lignes 282-313), avec la parallaxe au pointeur (`heroMove`), sauf sous `reduce` ;
    - veilleuse ;
    - `#travaux` (315-375) ;
    - fenêtre (694-731).
  - Les images passent par `next/image`. La photo est prioritaire, c'est le LCP.
  - Sans capture, la tuile à motif reste, sans le texte « [Capture à venir] ».
- [ ] **Étape 4 : vérifier.** `npx playwright test home` passe.
- [ ] **Étape 5 : commit.** `feat: accueil, présentation, veilleuse, projets phares et fenêtre Détails`

### Tâche 8 : accueil (compétences, services et interface de contact)

**Fichiers :**
- Créer :
  - `src/components/home/SkillsTree.tsx`, `src/components/home/Services.tsx` ;
  - `src/components/contact/ContactSection.tsx`, `ContactChannels.tsx`, `ContactForm.tsx`, `HanoiClock.tsx`, `CopyButton.tsx` ;
  - `src/lib/contact/validate.ts`.
- Tester : `tests/unit/validate.test.ts`, `tests/e2e/contact-form.spec.ts`.

**Interfaces :**
- Produit :
  - `contactSchema` (Zod) ;
  - `validateContact(input): { ok: true; data } | { ok: false; errors: Partial<Record<'name'|'mail'|'msg'|'ok', MessageKey>> }`.
  - Règles :
    - le nom est obligatoire (après `trim`) ;
    - l'e-mail respecte `/^[^@\s]+@[^@\s]+\.[^@\s]+$/` ;
    - le message fait de 10 à 500 caractères ;
    - le consentement vaut `true` ;
    - le sujet appartient à `poste | dev | ia | recherche | formation | autre`, ou est vide.
  - Ce module est partagé avec l'API du plan suivant.
- `<ContactSection id="travailler"|"contact" />` est partagé entre l'accueil et À propos. Le formulaire envoie `POST /api/contact`, et la réponse détermine l'affichage :
  - `200` : message « envoyé » ;
  - `503`, ou réponse non JSON : invitation à écrire à `profile.contactEmail` ;
  - `400` : erreurs par champ ;
  - `429` : message de limite.

- [ ] **Étape 1 : écrire les tests qui échouent.**
  - `validate.test.ts` :
    - un objet vide donne les erreurs `{name:'errName', mail:'errMail', msg:'errMsg', ok:'errOk'}` ;
    - un message de 9 caractères échoue, un de 10 passe et un de 501 échoue ;
    - `a@b` échoue et `a@b.co` passe.
  - `contact-form.spec.ts` :
    - un envoi vide fait apparaître le résumé d'erreurs, qui reçoit le focus et cite les 4 champs, et pose `aria-invalid="true"` sur le nom ;
    - avec une réponse simulée `200` (`page.route`), le titre « Message envoyé » apparaît ;
    - avec une réponse simulée `503`, un lien `mailto:yvantchoutouo13@gmail.com` apparaît.
- [ ] **Étape 2 : lancer les tests.** Ils échouent.
- [ ] **Étape 3 : implémenter.**
  - Le balisage vient de `Home.dc.html` : `#competences` (lignes 377-435), `#services` (500-538) et `#travailler` (540-659).
  - L'arbre des compétences met en évidence les projets qui utilisent une compétence, avec l'anneau orange `use`.
  - Les champs « Copier » copient l'e-mail et les téléphones.
  - L'horloge de Hanoï utilise `Intl` (`Asia/Ho_Chi_Minh`), avec un rendu serveur neutre pour éviter un écart d'hydratation.
- [ ] **Étape 4 : vérifier.** `npm test` passe, puis `npx playwright test contact-form` passe.
- [ ] **Étape 5 : commit.** `feat: compétences, services et interface de contact`

### Tâche 9 : accueil (graphe des relations)

**Fichiers :**
- Créer :
  - `src/components/graph/physics.ts` (pur) ;
  - `src/components/graph/GraphStatic.tsx` (serveur) ;
  - `src/components/graph/GraphActivator.tsx` (client léger) ;
  - `src/components/graph/GraphInteractive.tsx` (client, importé dynamiquement) ;
  - `src/components/graph/GraphPanel.tsx` ;
  - `src/styles/graph.css`.
- Tester : `tests/unit/physics.test.ts`, `tests/e2e/graph.spec.ts`.

**Interfaces :**
- Consomme : `graph` (tâche 4), avec des nœuds `{ id, type: 'domain'|'project'|'tech', x, y }` dans un repère de 1000 × 620 et des liens `{ a, b }`.
- Produit :
  - `type SimNode = { id; x; y; vx; vy; hx; hy; r; fixed?: boolean }` ;
  - `step(nodes: SimNode[], edges, opts: { t: number; highlighted: Set<string>; width: 1000; height: 620 }): void`, qui fait un pas de simulation sur place ;
  - `neighbors(id, edges): Set<string>`.
- Constantes reprises de `_tick` :
  - ressort vers la position d'origine, plus une dérive sinusoïdale d'amplitude 12 ;
  - ressort des liens 0.008, ou 0.014 avec une longueur de 0.8 × l'origine quand le lien est en évidence ;
  - amortissement 0.84 ;
  - 3 passes de résolution des chevauchements, avec 12/10 px de marge ;
  - positions bornées au cadre.

- [ ] **Étape 1 : écrire les tests qui échouent.**
  - `physics.test.ts` :
    - deux nœuds superposés sont séparés d'au moins `r1 + r2 + 10` après `step` ;
    - un nœud hors cadre revient dans `[r, 1000 − r]` ;
    - sans dérive (amplitude 0) et partant de sa position d'origine, un nœud y reste ;
    - `neighbors('kagoo')` contient les domaines et les technologies reliés.
  - `graph.spec.ts` :
    - avant le défilement, la section `#relations` porte `data-graph="static"`, puis `data-graph="interactive"` une fois défilée ;
    - Tab atteint un nœud, et Entrée met à jour le panneau `aria-live` avec le nom du nœud ;
    - sous `reduce`, les positions d'un nœud sont identiques à 500 ms d'écart.
- [ ] **Étape 2 : lancer les tests.** Ils échouent.
- [ ] **Étape 3 : implémenter.**
  - Port de `_tick` et du glisser par capture du pointeur.
  - Points lumineux sur les liens en évidence.
  - Nœuds en `<g role="button" tabindex="0">` avec leur `aria-label`.
  - `GraphActivator` lance un `IntersectionObserver` (`rootMargin: 600px`) puis importe `GraphInteractive`.
- [ ] **Étape 4 : vérifier.** `npm test` passe, puis `npx playwright test graph` passe.
- [ ] **Étape 5 : commit.** `feat: graphe des relations, chargé à l'approche et utilisable au clavier`

### Tâche 10 : page Projets

**Fichiers :**
- Créer :
  - `src/app/[locale]/projets/page.tsx` ;
  - `src/components/projects/ProjectsGrid.tsx` ;
  - `src/lib/projects-filter.ts`.
- Tester : `tests/unit/projects-filter.test.ts`, `tests/e2e/projects.spec.ts`.

**Interfaces :**
- Consomme : `ProjectCard` et `ProjectDialog` (tâche 7).
- Produit :
  - `type Filter = 'all' | 'ia' | 'saas' | 'web' | 'data'` ;
  - `filterProjects(projects, filter)` ;
  - `visibleFilters(projects)`, qui retire les filtres sans projet.

- [ ] **Étape 1 : écrire les tests qui échouent.**
  - `projects-filter.test.ts` :
    - les filtres renvoient 7 projets pour `ia` et 16 pour `all` ;
    - `visibleFilters` sur une liste sans `data` ne contient pas `data`.
  - `projects.spec.ts` :
    - `/fr/projets` montre 16 cartes, et le `role=status` affiche « 16 projets affichés » ;
    - un clic sur « IA » laisse 7 cartes et affiche « 7 projets affichés », et le bouton porte `aria-pressed="true"` ;
    - `/en/projects` affiche, après « AI », « 7 projects shown ».
- [ ] **Étape 2 : lancer les tests.** Ils échouent.
- [ ] **Étape 3 : implémenter.** Balisage de `Projects.dc.html` (lignes 195-248).
- [ ] **Étape 4 : vérifier.** `npm test` passe, puis `npx playwright test projects` passe.
- [ ] **Étape 5 : commit.** `feat: page Projets avec filtres et compteur`

### Tâche 11 : études de cas et pages de projet

**Fichiers :**
- Créer :
  - `src/app/[locale]/projets/[slug]/page.tsx` ;
  - `src/components/case-study/CaseStudyHeader.tsx`, `FactsAside.tsx`, `ArchDiagram.tsx`, `StepsList.tsx`, `ResultsTable.tsx`, `NextProject.tsx` ;
  - `src/styles/case-study.css`.
- Tester : `tests/unit/project-pages.test.ts`, `tests/e2e/case-studies.spec.ts`.

**Interfaces :**
- Produit :
  - `getProjectPage(locale, slug): { kind: 'full'; project; study } | { kind: 'light'; project } | null` ;
  - `nextProject(slug): { slug; title }`. Pour une étude de cas, c'est le `next` de l'étude. Pour une page légère, c'est le projet suivant dans l'ordre de la page Projets, en boucle.
  - Une page légère comprend l'en-tête (fil d'Ariane, titre, type, résumé comme chapeau, mention d'équipe), la couverture, la fiche (rôle, point clé, pile technique, liens) et le lien suivant.
  - Le libellé du lien suivant est « Projet suivant » / « Next project ». C'est un choix de conception, car la maquette ne prévoit que les études de cas.
- Les sections vides ne sont pas rendues.

- [ ] **Étape 1 : écrire les tests qui échouent.**
  - `project-pages.test.ts` :
    - `getProjectPage('fr','kg-builder').kind === 'full'` ;
    - `getProjectPage('fr','bizen').kind === 'light'` ;
    - un slug inconnu donne `null` ;
    - `nextProject('solvilo').slug === 'kg-builder'`.
  - `case-studies.spec.ts` :
    - depuis `/fr/projets/kg-builder`, « Étude de cas suivante » mène à `/fr/projets/goo-ai`, puis à `/fr/projets/solvilo`, puis à `/fr/projets/kg-builder` ;
    - `/fr/projets/bizen` a un `h1` « Bizen » et aucune section « Contexte » ;
    - `/fr/projets/inconnu` répond 404.
- [ ] **Étape 2 : lancer les tests.** Ils échouent.
- [ ] **Étape 3 : implémenter.**
  - Balisage de `CaseStudy.dc.html` (lignes 175-259) et de sa CSS (`cs-*`).
  - `generateStaticParams` couvre les 16 slugs dans les 2 langues.
- [ ] **Étape 4 : vérifier.** `npm test` passe, puis `npx playwright test case-studies` passe.
- [ ] **Étape 5 : commit.** `feat: études de cas complètes et pages de projet légères`

### Tâche 12 : À propos

**Fichiers :**
- Créer :
  - `src/app/[locale]/a-propos/page.tsx` ;
  - `src/components/about/AboutHero.tsx`, `OnThisPage.tsx`, `Timeline.tsx`, `TimelineProgress.tsx` (client), `Education.tsx` ;
  - `src/styles/about.css`.
- Tester : `tests/e2e/about.spec.ts`.

**Interfaces :**
- Consomme : `getCareer` (tâche 4) et `ContactSection` (tâche 8).
- `Timeline` associe `research[i]` et `experience[i]` sur une même ligne, comme dans les maquettes. Sous 760 px, les entrées sont empilées. La ligne centrale suit le défilement (`--p`).

- [ ] **Étape 1 : écrire les tests qui échouent** (`about.spec.ts`).
  - `/fr/a-propos` a pour `h1` « Bonjour, je suis Yvan. ».
  - Les 3 liens « Sur cette page » mènent à `#parcours`, `#formations` et `#contact`.
  - La page montre 13 entrées de parcours et 4 formations.
  - Aucun lien de CV n'apparaît en production.
  - Le lien Contact de l'en-tête vaut `#contact`.
- [ ] **Étape 2 : lancer les tests.** Ils échouent.
- [ ] **Étape 3 : implémenter.** Balisage de `Contact.dc.html` (lignes 165-260) et de sa CSS.
- [ ] **Étape 4 : vérifier.** `npx playwright test about` passe.
- [ ] **Étape 5 : commit.** `feat: page À propos avec parcours et formations`

### Tâche 13 : Publications

**Fichiers :**
- Créer :
  - `src/app/[locale]/recherche/page.tsx` ;
  - `src/components/research/Themes.tsx`, `PublicationsList.tsx` (client : filtres, citation), `CiteBox.tsx` ;
  - `src/styles/research.css`.
- Tester : `tests/e2e/research.spec.ts`.

**Interfaces :**
- `Publication.status` vaut `'published' | 'accepted' | 'preparation'`.
- `readHref` vaut `doi ? 'https://doi.org/' + doi : null`. Sans lien, le bouton affiche « Bientôt disponible » avec `aria-disabled`.
- « Citer » n'existe que si `bibtex` est disponible. La copie passe par `navigator.clipboard`, avec un statut `aria-live`.

- [ ] **Étape 1 : écrire les tests qui échouent** (`research.spec.ts`, build de production).
  - La page montre 2 articles. Celui « en préparation » est masqué, ainsi que son filtre.
  - Les filtres visibles sont Tous (2), Publiés (1) et Acceptés (1).
  - Il y a deux mentions « Bientôt disponible » et aucun bouton « Citer ».
  - En anglais, la glose anglaise du titre est visible.
- [ ] **Étape 2 : lancer les tests.** Ils échouent.
- [ ] **Étape 3 : implémenter.** Balisage de `Publications.dc.html` (lignes 174-222).
- [ ] **Étape 4 : vérifier.** `npx playwright test research` passe.
- [ ] **Étape 5 : commit.** `feat: page Publications avec filtres et citation BibTeX`

### Tâche 14 : blog et modèle d'article

**Fichiers :**
- Créer :
  - `src/lib/blog.ts` ;
  - `src/app/[locale]/blog/page.tsx`, `src/app/[locale]/blog/[slug]/page.tsx` ;
  - `src/components/blog/BlogIndex.tsx` (client : filtres), `ArticleCard.tsx`, `ArticleLayout.tsx`, `Toc.tsx`, `mdx-components.tsx` ;
  - `content/blog/fr/exemple-article.mdx` et `content/blog/en/exemple-article.mdx`, avec `draft: true` et le texte d'emplacement des maquettes ;
  - `src/styles/blog.css`.
- Tester : `tests/unit/blog.test.ts`, `tests/e2e/blog.spec.ts`.

**Interfaces :**
- Produit :
  - `type ArticleMeta = { slug; title; excerpt; date: string (ISO); theme: 'genai'|'agents'|'research'|'dev'|'teaching'; draft: boolean; readingMinutes: number }` ;
  - `listArticles(locale, { includeDrafts = SHOW_PLACEHOLDERS }): ArticleMeta[]`, trié par date décroissante ;
  - `getArticle(locale, slug)` → `{ meta, content: ReactElement, toc: { id; label }[] }`, via `compileMDX` de `next-mdx-remote/rsc`.
- Le même slug sert dans les deux langues.
- Sans article publié, la page affiche « Premiers articles bientôt » / « First articles coming soon ». Les cartes d'emplacement de `content/blog-placeholders.ts` n'apparaissent qu'avec `SHOW_PLACEHOLDERS`.

- [ ] **Étape 1 : écrire les tests qui échouent.**
  - `blog.test.ts` :
    - `listArticles('fr', { includeDrafts: false })` donne `[]` ;
    - avec `true`, il donne `exemple-article` ;
    - un en-tête sans `title` échoue au schéma.
  - `blog.spec.ts`, en production :
    - `/fr/blog` contient « Premiers articles bientôt » et aucune carte d'article ;
    - `/fr/blog/exemple-article` répond 404 ;
    - `/en/blog` contient « First articles coming soon ».
- [ ] **Étape 2 : lancer les tests.** Ils échouent.
- [ ] **Étape 3 : implémenter.**
  - Balisage de `Blog.dc.html` (lignes 178-209) et d'`Article.dc.html` (lignes 226-258) : sommaire collant, encadré « À retenir », bloc de code en JetBrains Mono et appel « Un projet en tête ? ».
  - `generateStaticParams` ne liste que les articles publiés en production.
- [ ] **Étape 4 : vérifier.** `npm test` passe, puis `npx playwright test blog` passe.
- [ ] **Étape 5 : commit.** `feat: blog, modèle d'article MDX et article d'exemple en brouillon`

### Tâche 15 : pages 404 et d'erreur, contrôles transverses et comparaison avec les maquettes

**Fichiers :**
- Créer :
  - `src/app/[locale]/not-found.tsx`, `src/app/[locale]/[...rest]/page.tsx`, `src/app/[locale]/error.tsx` ;
  - `src/app/not-found.tsx` ;
  - `tests/e2e/pages.spec.ts`.
- Tester : `tests/e2e/pages.spec.ts`.

**Interfaces :**
- `PAGES` couvre :
  - `/fr`, `/en`, `/fr/projets`, `/en/projects` ;
  - `/fr/projets/kg-builder`, `/en/projects/goo-ai`, `/fr/projets/bizen` ;
  - `/fr/a-propos`, `/en/about`, `/fr/recherche`, `/en/research`, `/fr/blog`, `/en/blog`.

- [ ] **Étape 1 : écrire les tests qui échouent** (`pages.spec.ts`).
  - Pour chaque page de `PAGES`, dans le projet desktop :
    - axe ne signale aucune violation (`AxeBuilder`, WCAG 2.2 AA), en thème sombre puis clair ;
    - le texte visible ne correspond pas à `/\[[^\]\n]{1,80}\]/`.
  - Pour chaque page de `PAGES`, dans le projet mobile : `scrollWidth <= 390`.
  - `/fr/nimporte` répond 404 avec un `h1` localisé et des liens vers l'accueil et les projets. `/en/nothing` répond pareil, en anglais.
- [ ] **Étape 2 : lancer les tests.** Ils échouent.
- [ ] **Étape 3 : implémenter.**
  - Les pages 404 et d'erreur reprennent le style du site.
  - Les violations axe sont corrigées à la source.
- [ ] **Étape 4 : comparer avec les maquettes (jetable).**
  - Un rendu statique de chaque maquette est fait à partir des données extraites : moteur `{{…}}`, `sc-for` et `sc-if` réécrit dans le scratchpad.
  - Captures côte à côte avec le site, à 1440 et 390 px, en thème sombre et clair.
  - Les écarts sont corrigés.
- [ ] **Étape 5 : vérifier.** `npm run lint && npm run typecheck && npm test && npm run test:e2e` passent.
- [ ] **Étape 6 : commit.** `feat: pages 404 et d'erreur, contrôles axe, mobile et emplacements`
