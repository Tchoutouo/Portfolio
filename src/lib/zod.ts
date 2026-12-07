// Point d'entrée unique de Zod pour le site (règle no-restricted-imports d'eslint.config.mjs).
import { z } from 'zod';

// Sans compilation à la volée : pour la préparer, Zod essaie `new Function` à la création de chaque
// schéma d'objet. La CSP du site n'autorise pas `eval` (src/lib/security-headers.ts) : la sonde
// échoue sans dommage, mais le navigateur la signale comme une violation, page après page.
z.config({ jitless: true });

export { z };
