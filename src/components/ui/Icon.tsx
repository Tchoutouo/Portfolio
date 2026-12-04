import type { SVGProps } from 'react';
import type { IconName } from '@/lib/icons';

type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'> & {
  name: IconName;
  /** Côté en pixels (les symboles sont dessinés sur 24 × 24). */
  size?: number;
};

/**
 * Logo ou pictogramme du sprite public/icons.svg. Toujours décoratif : le texte voisin
 * (ou l'aria-label du lien) porte le sens. Couleur : `fill` pour les logos, `stroke`
 * et `fill="none"` pour les pictogrammes au trait, comme dans les maquettes.
 */
export function Icon({ name, size = 16, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <use href={`/icons.svg#yv-i-${name}`} />
    </svg>
  );
}
