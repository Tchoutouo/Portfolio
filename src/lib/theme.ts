export const THEME_STORAGE_KEY = 'yv-theme';

export type Theme = 'dark' | 'light';

/**
 * Script exécuté en tête de page, avant le premier rendu :
 * - applique le thème mémorisé (sombre par défaut) pour éviter tout flash ;
 * - active les animations d'apparition (`data-motion`) seulement si le JavaScript tourne,
 *   que l'utilisateur n'a pas demandé moins d'animations et qu'IntersectionObserver existe,
 *   comme dans les maquettes. Sans JavaScript, rien n'est donc masqué.
 */
export const themeInitScript = `(function(){var d=document.documentElement;try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');d.setAttribute('data-theme',t==='light'?'light':'dark')}catch(e){d.setAttribute('data-theme','dark')}try{if('IntersectionObserver' in window&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)d.setAttribute('data-motion','')}catch(e){}})();`;

export function readTheme(): Theme {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Stockage indisponible (navigation privée stricte) : le choix vaut pour la page.
  }
}

/** Thème mémorisé, sombre par défaut : la règle du script de tête. */
export function storedTheme(): Theme {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

/** Réapplique le thème mémorisé, quand le script de tête n'a pas pu s'exécuter. */
export function restoreTheme(): void {
  document.documentElement.setAttribute('data-theme', storedTheme());
}

