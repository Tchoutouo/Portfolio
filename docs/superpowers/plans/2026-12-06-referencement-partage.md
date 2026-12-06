# Référencement et partage — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objectif :** chaque page déclare son titre, sa description, son adresse canonique, ses hreflang, ses balises Open Graph et Twitter et une image de partage 1200 × 630 ; le site sert `sitemap.xml`, `robots.txt`, `favicon.ico` et une icône Apple ; les pages portent les données structurées `Person`, `ScholarlyArticle`, `BlogPosting` et `BreadcrumbList`.

**Architecture :**
- `src/lib/seo/` regroupe des fonctions pures, testées sans Next :
  - `urls.ts` : chemins localisés, chemin sans langue (x-default), URL absolue, chemin de l'image de partage ;
  - `og.ts` : les textes de chaque image de partage ;
  - `metadata.ts` : l'objet `Metadata` d'une page ;
  - `jsonld.ts` : les données structurées ;
  - `sitemap.ts` : les entrées du sitemap.
- Les images sont servies par trois route handlers statiques sous `src/app/og/` (`force-static`, `generateStaticParams`, `dynamicParams = false`), rendus au build avec `ImageResponse` de `next/og`. Chaque page pointe explicitement vers son image dans `generateMetadata`. On n'utilise pas la convention `opengraph-image` : son texte alternatif ne peut pas changer de langue sans changer d'adresse, et une page qui définit `openGraph` perd l'image héritée de son parent (doc Next 16.5, « An inherited image disappears »).
- Les pages n'emploient que les vues de production (`placeholders = false`) : aucun emplacement « [à préciser] » ne peut sortir dans une balise, une image ou les données structurées, même en développement.
- hreflang : une seule source, le HTML. L'en-tête `Link` de next-intl est coupé (`alternateLinks: false`), car il ne sait pas qu'un article peut n'exister que dans une langue.
- Déjà fait au plan 1 : le JavaScript du graphe n'est chargé qu'à l'approche de sa section (`GraphActivator`), avec ses tests (`tests/e2e/graph.spec.ts`).

**Stack :** celle des plans 1 et 2, plus, en dépendances de développement : `@fontsource/inter` et `@fontsource/space-grotesk` (polices WOFF des images ; `ImageResponse` ne lit ni le WOFF2 ni les polices variables) et `sharp` (déjà installé par Next, rendu explicite pour le script des icônes).

**Spec :** `docs/superpowers/specs/2026-12-04-portfolio-yvaltt-design.md`, § 5.3 (hreflang, canonique), § 5.7, § 6 (favicon et icônes) ; `docs/design/IMPLEMENTATION.md` § 9 ; maquette `docs/design/mockups/ShareImages.dc.html`.

## Contraintes globales

- Docs, commentaires et commits en français ; identifiants en anglais. Chaque commit se termine par « Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com> ».
- Aucun contenu inventé. Les textes visibles viennent des messages et de `content/`. Seules additions : l'espace de messages `seo` :
  - `seo.role` : FR « Ingénieur logiciel et IA » (maquette des images de partage) ; EN « Software and AI engineer » (déjà dans `footer.tag` et `emails.ackRole`) ;
  - `seo.years`, `seo.projects`, `seo.papers` : FR « ans », « projets », « articles » (maquette) ; EN « years », « projects », « papers », premiers mots des libellés existants `home.stYears`, `home.stProjects`, `home.stPapers`. Formes ICU au pluriel (`{count, plural, one {…} other {…}}`).
- URL absolues construites sur `SITE_URL` (`src/lib/site.ts`, `https://yvaltt.com` par défaut).
- Aucune dépendance d'exécution nouvelle ; les images sont précalculées au build, l'image Docker n'a besoin ni des polices ni de sharp.
- La doc de référence est celle livrée avec Next : `node_modules/next/dist/docs/`.
- `robots.txt` ne bloque jamais `/og/` : LinkedIn, Facebook et X respectent robots.txt avant de lire une image de partage.

## Review Focus

1. Textes longs dans les images (titre, type ou stack d'un projet, titre d'article) : rien ne doit déborder ni chevaucher l'avatar ou le chiffre clé. → planche des 32 images de projets et des images d'accueil, vérifiée à l'œil (Task 1), et titre d'article limité à trois lignes.
2. Image refusée par un réseau : PNG, 1200 × 630, moins de 1 Mo, `Content-Type: image/png`, sans cookie ni redirection. → e2e de la Task 1.
3. Article présent dans une seule langue : ni hreflang, ni sitemap, ni x-default vers une page 404. → tests unitaires des Tasks 2 et 4.
4. Emplacement de contenu manquant qui sortirait dans une balise ou dans les données structurées en production. → e2e des Tasks 2 et 3.
5. Titre contenant `</script>` dans les données structurées : il ne doit pas fermer la balise. → test unitaire de la Task 3.

---

### Task 1: images de partage

**Fichiers :**
- Créer : `src/lib/seo/urls.ts`, `src/lib/seo/og.ts`, `src/lib/seo/og-render.tsx`, `src/components/og/cards.tsx`, `src/app/og/[locale]/route.tsx`, `src/app/og/[locale]/projets/[slug]/route.tsx`, `src/app/og/[locale]/blog/[slug]/route.tsx`
- Modifier : `src/components/ui/Avatar.tsx`, `src/proxy.ts`, `messages/fr.json`, `messages/en.json`, `package.json`
- Tests : `tests/unit/seo-urls.test.ts`, `tests/unit/seo-og.test.ts`, `tests/e2e/seo.spec.ts`

**Interfaces :**
- Produit, dans `src/lib/seo/urls.ts` :
  ```ts
  export type SeoHref =
    | '/' | '/projets' | '/recherche' | '/blog' | '/a-propos'
    | { pathname: '/projets/[slug]'; params: { slug: string } }
    | { pathname: '/blog/[slug]'; params: { slug: string } };
  export const projectHref: (slug: string) => SeoHref;
  export const articleHref: (slug: string) => SeoHref;
  export function localePath(locale: Locale, href: SeoHref): string;   // getPathname de next-intl
  export function neutralPath(href: SeoHref): string;                  // sans préfixe de langue
  export function absoluteUrl(path: string): string;                   // SITE_URL + path
  export function ogImagePath(locale: Locale, href: SeoHref): string;
  export function displayUrl(path: string): string;                    // hôte de SITE_URL + path
  ```
- Produit, dans `src/lib/seo/og.ts` :
  ```ts
  export type HomeCardData = { name: string; role: string; tagline: string; stats: { value: string; label: string }[]; site: string };
  export type ProjectCardData = { kicker: string; title: string; subtitle: string | null; tags: string[]; metric: { value: string; label: string | null } | null; url: string };
  export type ArticleCardData = { theme: string; title: string; byline: string; url: string };
  export function homeCard(locale: Locale): HomeCardData;
  export function projectCard(locale: Locale, slug: string): ProjectCardData | null;
  export function articleCard(locale: Locale, meta: ArticleMeta): ArticleCardData;
  ```
- Produit : `renderOgImage(element: ReactElement): Promise<ImageResponse>` et `OG_SIZE = { width: 1200, height: 630 }` (`og-render.tsx`) ; `AvatarArt({ size, clipId })`, sans hook, dans `Avatar.tsx`.

- [ ] **Étape 1 : tests des adresses** (`tests/unit/seo-urls.test.ts`)

```ts
expect(localePath('en', projectHref('solvilo'))).toBe('/en/projects/solvilo');
expect(neutralPath('/')).toBe('/');
expect(neutralPath('/a-propos')).toBe('/a-propos');
expect(neutralPath(projectHref('solvilo'))).toBe('/projets/solvilo');
expect(absoluteUrl('/fr')).toBe('https://yvaltt.com/fr');
expect(ogImagePath('en', '/a-propos')).toBe('/og/en');          // pages de rubrique : image de l'accueil
expect(ogImagePath('en', projectHref('solvilo'))).toBe('/og/en/projets/solvilo');
expect(ogImagePath('fr', articleHref('mon-article'))).toBe('/og/fr/blog/mon-article');
expect(displayUrl('/')).toBe('yvaltt.com');
expect(displayUrl('/fr/projets/solvilo')).toBe('yvaltt.com/fr/projets/solvilo');
```

Run : `npx vitest run tests/unit/seo-urls.test.ts` — Expected : FAIL, module introuvable.

- [ ] **Étape 2 : écrire `urls.ts`** ; `neutralPath` retire le préfixe `/fr` du chemin français (`/fr` devient `/`). Relancer — Expected : PASS.

- [ ] **Étape 3 : tests des textes des images** (`tests/unit/seo-og.test.ts`)

```ts
expect(homeCard('fr')).toEqual({
  name: 'Yvan Tchoutouo', role: 'Ingénieur logiciel et IA',
  tagline: "Des systèmes d'IA, livrés comme du logiciel solide.",
  stats: [{ value: '+6', label: 'ans' }, { value: '+15', label: 'projets' }, { value: '2', label: 'articles' }],
  site: 'yvaltt.com',
});
expect(homeCard('en').role).toBe('Software and AI engineer');
expect(homeCard('en').stats.map((s) => s.label)).toEqual(['years', 'projects', 'papers']);
expect(projectCard('fr', 'solvilo')).toEqual({
  kicker: 'Étude de cas', title: 'Solvilo', subtitle: 'IA · résolution des différends',
  tags: ['Spring Boot', 'FastAPI', 'React', 'Microservices'],
  metric: { value: '8', label: 'modules en ligne, en 4 langues' },
  url: 'yvaltt.com/fr/projets/solvilo',
});
expect(projectCard('en', 'bizen')).toMatchObject({ kicker: 'Project', subtitle: 'AI · business agent', tags: ['FastAPI', 'GraphDB'], metric: null, url: 'yvaltt.com/en/projects/bizen' });
expect(projectCard('fr', 'inconnu')).toBeNull();
expect(articleCard('fr', { slug: 'a', title: 'T', excerpt: 'E', date: '2026-12-05', theme: 'agents', draft: false, readingMinutes: 3 }))
  .toEqual({ theme: 'Agents IA', title: 'T', byline: 'Yvan Tchoutouo · 5 décembre 2026', url: 'yvaltt.com/fr/blog' });
// Pour chaque projet et chaque langue : aucun texte de la carte ne contient d'emplacement « […] ».
```

Run : `npx vitest run tests/unit/seo-og.test.ts` — Expected : FAIL.

- [ ] **Étape 4 : messages `seo` et `og.ts`.** Ajouter l'espace `seo` (contraintes globales) aux deux fichiers de messages. `og.ts` lit les messages avec `createTranslator` (comme `src/lib/contact/emails.ts`) et les contenus avec les vues de production :
  - accueil : `getProfile(locale, false).shortName`, `seo.role`, `home.heroWords`, `content.stats` (« + » si `plus`) ;
  - projet : sur-titre `projects.links.caseStudy` pour une étude de cas complète, `home.types.project` sinon ; sous-titre = `kind` du projet ; les 4 premières entrées de `stack` ; chiffre clé = `metric` et `metricLabel` de l'étude de cas (aucun pour une page légère) ;
  - article : `blog.categories.<theme>`, `profile.shortName · formatArticleDate(…)`, adresse du blog.

  Relancer `npx vitest run tests/unit/seo-og.test.ts tests/unit/messages.test.ts` — Expected : PASS.

- [ ] **Étape 5 : test e2e des images** (`tests/e2e/seo.spec.ts`, `describe('images de partage')`, avec l'objet `request`)

Pour `/og/fr`, `/og/en`, `/og/fr/projets/solvilo`, `/og/en/projets/bizen` : statut 200, `content-type` `image/png`, corps de moins de 1 Mo, largeur 1200 et hauteur 630 lues dans l'en-tête IHDR (`readUInt32BE(16)`, `readUInt32BE(20)`), aucun `set-cookie`. Pour `/og/fr/projets/inconnu` et `/og/de` : 404.

- [ ] **Étape 6 : rendu.**
  - `npm i -D @fontsource/inter @fontsource/space-grotesk` ;
  - `og-render.tsx` charge à la première image, et une seule fois, les WOFF latin Inter 400 et 600 et Space Grotesk 700 depuis `node_modules/@fontsource/*/files/` (lecture dans la fonction, pas au chargement du module) ;
  - `cards.tsx` reprend `ShareImages.dc.html` :
    - fond `#101B20`, texte `#F5F7F2`, gris `#B5C2C4`, orange `#F47721`, lime `#C6F15B`, bordures `#2A3A40` ;
    - grand Y en filigrane (opacité 0,12 ; 520 × 634 ; right −60, bottom −90) ;
    - logo et « YVALTT » en (72, 64) ; adresse en bas à gauche (left 72, bottom 60, 22 px) ;
    - tailles et marges des trois modèles reprises de la maquette ;
    - sans le coin arrondi ni la bordure de 1 px : ils appartiennent au cadre de présentation du canevas ;
    - titre d'article coupé à trois lignes ; chiffre clé à 150 px jusqu'à 3 caractères, 120 px au-delà ;
  - `Avatar.tsx` : extraire `AvatarArt` sans hook, avec l'attribut `stroke="#2A3A40"` sur l'anneau et `opacity="0"` sur les points (la CSS du site garde la main) ; `Avatar` appelle `useId()` et rend `AvatarArt` ;
  - les trois routes : `dynamic = 'force-static'`, `dynamicParams = false`, `generateStaticParams` (langues ; langues × slugs des projets ; langues × `listArticles`) et `GET` qui rend la carte ;
  - `src/proxy.ts` : matcher `'/((?!api|og/|_next|.*\\..*).*)'`.

- [ ] **Étape 7 : vérifier.** `npm run build` (les routes `/og/…` sont marquées statiques), puis `npx playwright test tests/e2e/seo.spec.ts` — Expected : PASS. Planche : extraire les PNG des 34 images du build et les regarder à côté de la maquette (accueil FR et EN, Solvilo, un titre de projet long, un `kind` long). En développement, regarder aussi `/og/fr/blog/exemple-article`.

- [ ] **Étape 8 : commit** `feat: images de partage générées au build (accueil, projets, articles)`.

### Task 2: métadonnées par page

**Fichiers :**
- Créer : `src/lib/seo/metadata.ts`
- Modifier : `src/i18n/routing.ts` (`alternateLinks: false`) et le `generateMetadata` des sept pages : `src/app/[locale]/page.tsx`, `projets/page.tsx`, `projets/[slug]/page.tsx`, `recherche/page.tsx`, `blog/page.tsx`, `blog/[slug]/page.tsx`, `a-propos/page.tsx`
- Tests : `tests/unit/seo-metadata.test.ts`, `tests/e2e/seo.spec.ts`

**Interfaces :**
- Consomme : `localePath`, `neutralPath`, `absoluteUrl`, `ogImagePath` (Task 1) ; `pageTitle` (`src/lib/title.ts`).
- Produit :
  ```ts
  export type PageSeo = {
    locale: Locale; href: SeoHref;
    name: string;                      // titre = pageTitle(name)
    description: string | null;        // null : aucune balise de description
    locales?: readonly Locale[];       // langues où la page existe ; toutes par défaut
    published?: string;                // article : AAAA-MM-JJ
  };
  export function pageMetadata(seo: PageSeo): Metadata;
  ```

- [ ] **Étape 1 : tests** (`tests/unit/seo-metadata.test.ts`)

```ts
const m = pageMetadata({ locale: 'en', href: projectHref('solvilo'), name: 'Solvilo', description: 'D' });
expect(m.title).toBe('YVALTT — Solvilo');
expect(m.alternates).toEqual({
  canonical: 'https://yvaltt.com/en/projects/solvilo',
  languages: { fr: 'https://yvaltt.com/fr/projets/solvilo', en: 'https://yvaltt.com/en/projects/solvilo', 'x-default': 'https://yvaltt.com/projets/solvilo' },
});
expect(m.openGraph).toMatchObject({ type: 'website', siteName: 'YVALTT', locale: 'en_US', alternateLocale: ['fr_FR'],
  url: 'https://yvaltt.com/en/projects/solvilo', title: 'YVALTT — Solvilo', description: 'D',
  images: [{ url: 'https://yvaltt.com/og/en/projets/solvilo', width: 1200, height: 630, alt: 'YVALTT — Solvilo', type: 'image/png' }] });
expect(m.twitter).toMatchObject({ card: 'summary_large_image', images: ['https://yvaltt.com/og/en/projets/solvilo'] });
// Accueil FR : canonique https://yvaltt.com/fr, x-default https://yvaltt.com/, image https://yvaltt.com/og/fr.
// Article français seul (locales: ['fr'], published: '2026-12-05') : languages = { fr } seulement, ni en ni x-default ;
//   alternateLocale = [] ; openGraph.type 'article', publishedTime '2026-12-05'.
// description null : ni `description`, ni openGraph.description, ni twitter.description.
```

Run : `npx vitest run tests/unit/seo-metadata.test.ts` — Expected : FAIL.

- [ ] **Étape 2 : écrire `metadata.ts`** (locales OG : `fr_FR`, `en_US` ; `authors` d'un article : l'adresse À propos de la langue). Relancer — Expected : PASS.

- [ ] **Étape 3 : e2e** (`tests/e2e/seo.spec.ts`, `describe('métadonnées')`)

| Page | fr | en | x-default | image |
|---|---|---|---|---|
| `/fr` | `/fr` | `/en` | `/` | `/og/fr` |
| `/en/projects` | `/fr/projets` | `/en/projects` | `/projets` | `/og/en` |
| `/fr/projets/solvilo` | `/fr/projets/solvilo` | `/en/projects/solvilo` | `/projets/solvilo` | `/og/fr/projets/solvilo` |
| `/en/projects/bizen` | `/fr/projets/bizen` | `/en/projects/bizen` | `/projets/bizen` | `/og/en/projets/bizen` |
| `/fr/recherche` | `/fr/recherche` | `/en/research` | `/recherche` | `/og/fr` |
| `/en/about` | `/fr/a-propos` | `/en/about` | `/a-propos` | `/og/en` |
| `/fr/blog` | `/fr/blog` | `/en/blog` | `/blog` | `/og/fr` |

Pour chaque ligne :
- `link[rel=canonical]` = `https://yvaltt.com` + page ; les trois `link[rel=alternate][hreflang]` du tableau ;
- `meta[name=description]` non vide, sans emplacement `[…]` ;
- `og:url` = canonique ; `og:image` = `https://yvaltt.com` + image, et ce chemin répond 200 `image/png` sur le serveur de test ;
- `twitter:card` = `summary_large_image`.

En plus, la réponse de `/fr/projets` n'a pas d'en-tête `link` contenant `hreflang`.

- [ ] **Étape 4 : brancher les pages.** Chaque `generateMetadata` renvoie `pageMetadata(…)`. Le nom reste celui des titres actuels. Les descriptions :

| Page | Description |
|---|---|
| accueil | `home.heroP` |
| projets | `projects.pIntro` |
| projet | `lede` de l'étude de cas (vue de production), sinon `summary` du projet |
| publications | `research.pubIntro` |
| blog | `blog.blogIntro` |
| article | `excerpt` ; `locales` = langues où `listArticles` contient le slug ; `published` = date |
| À propos | `about.aP1` |

  Puis `alternateLinks: false` dans `routing.ts`.

- [ ] **Étape 5 : vérifier.** `npm run typecheck && npx vitest run && npx playwright test tests/e2e/seo.spec.ts tests/e2e/pages.spec.ts tests/e2e/locale.spec.ts` — Expected : PASS (les titres de `pages.spec.ts` sont inchangés).

- [ ] **Étape 6 : commit** `feat: métadonnées de chaque page (canonique, hreflang, Open Graph, Twitter)`.

### Task 3: données structurées JSON-LD

**Fichiers :**
- Créer : `src/lib/seo/jsonld.ts`, `src/components/seo/JsonLd.tsx`
- Modifier : les sept pages de la Task 2
- Tests : `tests/unit/seo-jsonld.test.ts`, `tests/e2e/seo.spec.ts`

**Interfaces :**
- Produit :
  ```ts
  export const PERSON_ID: string;                                    // `${SITE_URL}/#person`
  export function jsonLdString(data: object): string;               // JSON.stringify, « < » échappé en <
  export function personJsonLd(input: { profile: ProfileView; role: string; image: string }): object;
  export function breadcrumbJsonLd(locale: Locale, trail: { name: string; href: SeoHref }[]): object; // préfixe « YVALTT » → accueil
  export function scholarlyArticlesJsonLd(publications: PublicationView[], profile: ProfileView): object[];
  export function blogPostingJsonLd(input: { meta: ArticleMeta; locale: Locale; profile: ProfileView }): object;
  export function JsonLd({ data }: { data: object }): ReactElement; // <script type="application/ld+json">
  ```

- [ ] **Étape 1 : tests** (`tests/unit/seo-jsonld.test.ts`)

```ts
const raw = jsonLdString({ headline: '</script><script>alert(1)</script>' });
expect(raw).not.toContain('</script>');
expect(JSON.parse(raw).headline).toBe('</script><script>alert(1)</script>');

const person = personJsonLd({ profile: getProfile('fr', false), role: 'Ingénieur logiciel et IA', image: 'https://yvaltt.com/p.jpg' });
expect(person).toMatchObject({ '@context': 'https://schema.org', '@type': 'Person', '@id': 'https://yvaltt.com/#person',
  name: 'Yvan Valdes Tchoutouo Tcheunjio', alternateName: 'Yvan Tchoutouo', jobTitle: 'Ingénieur logiciel et IA',
  url: 'https://yvaltt.com/', image: 'https://yvaltt.com/p.jpg' });
expect(person.sameAs).toEqual(['https://www.linkedin.com/in/valdes-tchoutouo-337b861b0/', 'https://github.com/Tchoutouo']); // Scholar manquant : absent

const crumbs = breadcrumbJsonLd('en', [{ name: 'Projects', href: '/projets' }, { name: 'Solvilo', href: projectHref('solvilo') }]);
expect(crumbs.itemListElement).toEqual([
  { '@type': 'ListItem', position: 1, name: 'YVALTT', item: 'https://yvaltt.com/en' },
  { '@type': 'ListItem', position: 2, name: 'Projects', item: 'https://yvaltt.com/en/projects' },
  { '@type': 'ListItem', position: 3, name: 'Solvilo', item: 'https://yvaltt.com/en/projects/solvilo' },
]);

const papers = scholarlyArticlesJsonLd(getPublications('fr', false).publications, getProfile('fr', false));
expect(papers).toHaveLength(2);                       // l'article sans titre n'est pas une vue de production
// PFIA 2026 (publié) : datePublished '2026' ; EGC 2027 (accepté) : pas de datePublished.
// Chacun : '@type' ScholarlyArticle, inLanguage 'fr', author { '@type': 'Person', '@id': PERSON_ID, name: 'Yvan Tchoutouo' },
//   keywords = tags joints par « , » ; aucun « [ » dans JSON.stringify(papers).
// blogPostingJsonLd : headline, description (excerpt), datePublished, inLanguage, url et mainEntityOfPage = adresse de l'article,
//   image = https://yvaltt.com/og/<langue>/blog/<slug>, author = la même référence Person.
```

Run : `npx vitest run tests/unit/seo-jsonld.test.ts` — Expected : FAIL.

- [ ] **Étape 2 : écrire `jsonld.ts` et `JsonLd.tsx`.** Relancer — Expected : PASS.

- [ ] **Étape 3 : e2e** (`describe('données structurées')`)
  - `/fr` : un seul `Person`, dont `sameAs` contient le LinkedIn et le GitHub, et dont l'`image` répond 200 sur le serveur de test ;
  - `/en/projects/goo-ai` : `BreadcrumbList` aux noms `['YVALTT', 'Projects', 'GOO AI']`, dernier `item` `https://yvaltt.com/en/projects/goo-ai` ;
  - `/fr/recherche` : deux `ScholarlyArticle` ;
  - `/en/about` : un `Person` et un `BreadcrumbList` ;
  - sur chaque page du tableau de la Task 2 : chaque bloc se lit avec `JSON.parse`, et aucun ne contient d'emplacement `[…]`.

- [ ] **Étape 4 : placer les blocs.**
  - accueil : `Person`, avec la photo `src/assets/yvan-photo.jpg` (import statique, `absoluteUrl(photo.src)`) ;
  - À propos : `Person` et fil `[À propos]` ;
  - projets : fil `[Projets]` ;
  - projet : fil `[Projets, titre]` ;
  - publications : fil `[Publications]` et `ScholarlyArticle` ;
  - blog : fil `[Blog]` ;
  - article : fil `[Blog, titre]` et `BlogPosting`.

  Les noms des fils reprennent ceux des titres de page.

- [ ] **Étape 5 : vérifier.** `npm run typecheck && npx vitest run && npx playwright test tests/e2e/seo.spec.ts` — Expected : PASS. En développement, contrôler le bloc `BlogPosting` de `/fr/blog/exemple-article`.

- [ ] **Étape 6 : commit** `feat: données structurées (Person, publications, articles, fil d'Ariane)`.

### Task 4: sitemap.xml et robots.txt

**Fichiers :**
- Créer : `src/lib/seo/sitemap.ts`, `src/app/sitemap.ts`, `src/app/robots.ts`
- Tests : `tests/unit/seo-sitemap.test.ts`, `tests/e2e/seo.spec.ts`

**Interfaces :**
- Produit :
  ```ts
  export type SitemapInput = { projects: readonly string[]; articles: Record<Locale, readonly { slug: string; date: string }[]> };
  export function sitemapEntries(input: SitemapInput): MetadataRoute.Sitemap;
  ```
  Une entrée par page et par langue où elle existe. `alternates.languages` liste ces langues, plus `x-default` quand la page existe dans toutes. `lastModified` vaut la date des seuls articles.

- [ ] **Étape 1 : tests** (`tests/unit/seo-sitemap.test.ts`)
  - `{ projects: ['solvilo'], articles: { fr: [], en: [] } }` → 12 entrées (5 rubriques et 1 projet, × 2 langues) ;
  - celle de `https://yvaltt.com/en/projects/solvilo` a `languages` = fr, en et `x-default` (`https://yvaltt.com/projets/solvilo`) ;
  - un article `{ slug: 'a', date: '2026-12-05' }` en français seulement donne une entrée `https://yvaltt.com/fr/blog/a`, avec `lastModified: '2026-12-05'` et `languages` = `{ fr }` seulement ;
  - aucune URL n'apparaît deux fois.

  Run : `npx vitest run tests/unit/seo-sitemap.test.ts` — Expected : FAIL.

- [ ] **Étape 2 : écrire les trois fichiers.**
  - `app/sitemap.ts` passe les slugs de `content.projects` et `listArticles(locale, { includeDrafts: false })` ;
  - `app/robots.ts` renvoie `{ rules: [{ userAgent: '*', allow: '/', disallow: ['/api/'] }], sitemap: \`${SITE_URL}/sitemap.xml\` }`.

  Relancer — Expected : PASS.

- [ ] **Étape 3 : e2e** (`describe('sitemap et robots')`)
  - `/sitemap.xml` : 200 ; 42 balises `<url>` (21 pages × 2 langues : 5 rubriques et 16 projets, aucun article publié) ; contient `<loc>https://yvaltt.com/en/projects/solvilo</loc>` et `hreflang="x-default"` ;
  - `/robots.txt` : contient `Allow: /`, `Disallow: /api/` et `Sitemap: https://yvaltt.com/sitemap.xml`, mais pas `/og`.

  Lancer `npx playwright test tests/e2e/seo.spec.ts` — Expected : PASS.

- [ ] **Étape 4 : commit** `feat: sitemap.xml avec les deux langues, et robots.txt`.

### Task 5: favicon et icône Apple

**Fichiers :**
- Créer : `scripts/ico.ts` (assemblage ICO pur), `scripts/make-icons.mts`, `src/app/favicon.ico`, `src/app/apple-icon.png`
- Modifier : `package.json` (`"icons": "tsx scripts/make-icons.mts"`, `sharp` en dépendance de développement, à la version déjà installée)
- Tests : `tests/unit/ico.test.ts`, `tests/e2e/seo.spec.ts`

**Interfaces :**
- Produit : `icoFromPngs(images: { size: number; png: Buffer }[]): Buffer` (ICO à PNG intégrés, en-tête `00 00 01 00`, une entrée de 16 octets par image, octet de taille 0 pour 256).

- [ ] **Étape 1 : test** (`tests/unit/ico.test.ts`). Avec deux faux PNG de 16 et 32 :
  - octets 0 à 5 : `00 00 01 00 02 00` ;
  - première entrée : largeur 16, hauteur 16, 32 bits par pixel, taille et position des données justes ;
  - les données du second PNG se retrouvent telles quelles à leur position.

  Run : `npx vitest run tests/unit/ico.test.ts` — Expected : FAIL.

- [ ] **Étape 2 : écrire `scripts/ico.ts` et `scripts/make-icons.mts`.** Le script lit `src/app/icon.svg` avec sharp :
  - `favicon.ico` en 16, 32 et 48 px ;
  - `apple-icon.png` en 180 × 180, avec des coins carrés (`rx="14"` remplacé par `rx="0"`, car iOS arrondit lui-même).

  Lancer `npm run icons`, puis le test — Expected : PASS.

- [ ] **Étape 3 : e2e** (`describe('icônes')`)
  - `/favicon.ico` : 200, commence par `00 00 01 00` et annonce 3 images ;
  - `/fr` déclare `link[rel="apple-touch-icon"]`, et son adresse répond 200 `image/png`, en 180 × 180.

  Lancer `npx playwright test tests/e2e/seo.spec.ts` — Expected : PASS.

- [ ] **Étape 4 : commit** `feat: favicon.ico et icône Apple tirés du logo Y`.

### Fin

- [ ] Suite complète : `npm run lint && npm run typecheck && npx vitest run && npx playwright test`.
- [ ] Relecture finale du lot, puis `main` avancé, poussé et déployé à la main.
- [ ] Contrôles en ligne :
  - balises de `/fr`, `/en/projects/solvilo` et `/en/about` ;
  - `curl` des images (`image/png`, 1200 × 630) ;
  - `/sitemap.xml`, `/robots.txt`, `/favicon.ico` ;
  - n8n et dlmm toujours en service.
