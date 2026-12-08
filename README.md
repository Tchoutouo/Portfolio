# yvaltt.com

Portfolio bilingue (français par défaut, anglais) d'Yvan Tchoutouo, ingénieur logiciel et IA.

- Conception : `docs/superpowers/specs/2026-12-04-portfolio-yvaltt-design.md`
- Maquettes et plan d'origine : `docs/design/` (copie du canevas Design)
- Plans d'implémentation : `docs/superpowers/plans/`

## Commandes

Prérequis : Node 24 et npm.

```bash
npm install
npm run dev           # http://localhost:3000, emplacements « [à préciser] » visibles
npm run build         # build de production, emplacements masqués (puis scripts/compile-hints.mjs)
npm start
npm run lint
npm run typecheck
npm test              # tests unitaires (Vitest), deux fois : messages sources, puis compilés comme au build
npm run test:e2e      # tests de bout en bout (Playwright, sur le build de production)
npm run lighthouse    # Lighthouse CI : build, puis 5 passes sur 5 pages (seuils dans lighthouserc.cjs)
```

Avant le premier `test:e2e` : `npx playwright install chromium`.

`npm run build` enchaîne `next build` et `scripts/compile-hints.mjs`, qui demande à Chrome de compiler les scripts pendant leur téléchargement : un `next build` seul donne un site plus lent au démarrage, sans erreur. Les rapports de `npm run lighthouse` restent sur le disque, dans `.lighthouseci/` (non versionné).

## Mise en ligne

Un push sur `main` lance les tests et Lighthouse CI, puis le déploiement sur le VPS (https://yvaltt.com) ; un push sur une autre branche lance seulement les tests et Lighthouse CI. Voir `deploy/README.md`.

## Variables d'environnement

Voir `.env.example`. Les secrets ne sont jamais versionnés : ils vivent dans `.env.local` en local et dans `/opt/portfolio/prod/web.env` sur le VPS.
