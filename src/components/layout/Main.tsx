import type { ComponentProps } from 'react';

/**
 * Contenu principal de chaque page : cible du lien d'évitement (SkipLink). `tabIndex={-1}` lui
 * permet de recevoir le focus de ce lien, sans devenir un arrêt de la touche Tab.
 */
export function Main(props: ComponentProps<'main'>) {
  return <main id="main-content" tabIndex={-1} {...props} />;
}
