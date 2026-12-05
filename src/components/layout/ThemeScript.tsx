'use client';

import { useLayoutEffect } from 'react';
import { restoreTheme, themeInitScript } from '@/lib/theme';

/**
 * Script du thème, en tête de page : il s'exécute avant le premier affichage d'une page servie.
 * Une page 404 ou d'erreur arrive en gabarit vide que le navigateur remplit lui-même (Next 16 ne
 * la rend pas côté serveur) ; React n'exécute pas alors ce script : l'effet réapplique le thème.
 */
export function ThemeScript() {
  useLayoutEffect(restoreTheme, []);
  return <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />;
}
