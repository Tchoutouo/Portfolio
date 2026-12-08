// Lighthouse CI (spec § 2 et § 5.10) : au moins 0,95 dans les quatre catégories, sur cinq pages,
// en local (`npm run lighthouse`) comme dans GitHub Actions (job « lighthouse »).
//
// Build hermétique, comme celui de Playwright : sans Turnstile ni Umami, un service tiers en
// panne ne fait pas échouer la CI. Réglages par défaut de Lighthouse : téléphone, réseau et
// processeur ralentis par simulation. Médiane de cinq passes par page.
//
// Une exception : la performance de Projets et de l'étude de cas, à 0,90. Leur plus grand élément
// est une image, et la simulation de Lighthouse la date après chaque requête finie avant son
// affichage. Servie en local, la page a tout reçu avant son premier rendu : scripts, polices et
// sprite d'icônes comptent alors dans le LCP (≈ 2,8 s), quand les pages dont le plus grand élément
// est un texte n'attendent que le HTML et le CSS (≈ 1 s). Mesurées ainsi, ces deux pages oscillent
// entre 0,93 et 0,96 sans que le site change : à 0,95, la CI échouerait une fois sur deux.
// Décision soumise à Yvan (registre de l'audit, tâche 6).
const PORT = 3200;
const PAGES = ['/fr', '/fr/projets', '/fr/projets/solvilo', '/fr/a-propos', '/fr/recherche'];

const atLeast = (minScore) => ['error', { minScore, aggregationMethod: 'median-run' }];
const categories = (performance) => ({
  'categories:performance': atLeast(performance),
  'categories:accessibility': atLeast(0.95),
  'categories:best-practices': atLeast(0.95),
  'categories:seo': atLeast(0.95),
});

module.exports = {
  ci: {
    collect: {
      startServerCommand: `NEXT_PUBLIC_TURNSTILE_SITE_KEY= NEXT_PUBLIC_UMAMI_WEBSITE_ID= NEXT_PUBLIC_UMAMI_SRC= npm run build && npm run start -- ${PORT}`,
      // Message de démarrage du serveur autonome (scripts/serve-standalone.mjs lance server.js).
      startServerReadyPattern: 'Ready in',
      // Le build compte dans l'attente du serveur.
      startServerReadyTimeout: 300000,
      url: PAGES.map((path) => `http://localhost:${PORT}${path}`),
      numberOfRuns: 5,
    },
    assert: {
      // Chaque page relève d'une seule ligne (adresse finale, expression régulière).
      assertMatrix: [
        { matchingUrlPattern: '/fr(/a-propos|/recherche)?$', assertions: categories(0.95) },
        { matchingUrlPattern: '/fr/projets(/solvilo)?$', assertions: categories(0.9) },
      ],
    },
    // Rapports sur le disque seulement : aucun envoi vers un stockage public.
    upload: { target: 'filesystem', outputDir: '.lighthouseci/rapports' },
  },
};
