import type { IconColors } from '@/lib/content/schemas';

/**
 * Couleurs des logos de technologies, une variable CSS par icône (`--ic-python`…) : valeur
 * du thème sombre sur :root, du thème clair sous data-theme="light". Le changement de thème
 * se fait donc sans React, comme le reste des jetons.
 */
export function iconColorCss(colors: IconColors): string {
  const entries = Object.entries(colors);
  const dark = entries.map(([name, c]) => `--ic-${name}:${c.dark}`).join(';');
  const light = entries.map(([name, c]) => `--ic-${name}:${c.light}`).join(';');
  return `:root{${dark}}[data-theme='light']{${light}}`;
}

/** Feuille de style des couleurs d'icônes, à placer une fois dans <head>. */
export function IconColorStyles({ colors }: { colors: IconColors }) {
  return <style dangerouslySetInnerHTML={{ __html: iconColorCss(colors) }} />;
}
