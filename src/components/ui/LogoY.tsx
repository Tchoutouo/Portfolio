type LogoYProps = {
  /** Hauteur en pixels ; la largeur suit le dessin (160 × 195). */
  size?: number;
  className?: string;
};

/** Le Y à facettes de YVALTT (en-tête, pied de page). Décoratif : le lien voisin porte le nom. */
export function LogoY({ size = 32, className }: LogoYProps) {
  return (
    <svg width={Math.round((size * 160) / 195)} height={size} viewBox="0 0 160 195" aria-hidden="true" className={className}>
      <polygon points="0,0 48,58 78,90 78,133 25,190 48,100" fill="#A3D900" />
      <polygon points="0,0 75,0 48,58" fill="#C6F15B" />
      <polygon points="75,0 156,0 105,50 130,80 78,90 48,58" fill="#F47721" />
      <polygon points="78,90 130,80 130,125 78,160" fill="#E85D24" />
      <polygon points="110,50 117,43 125,51 118,60" fill="#C6F15B" />
    </svg>
  );
}
