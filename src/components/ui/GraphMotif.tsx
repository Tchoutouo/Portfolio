/**
 * Motif de graphe des tuiles du blog (Blog.dc.html, Article.dc.html), repris par les pages 404
 * et d'erreur : le nœud central prend la couleur donnée.
 */
export function GraphMotif({ color }: { color: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
      <g stroke="#B5C2C4" strokeWidth="1" opacity="0.3">
        <line x1="60" y1="50" x2="150" y2="96" />
        <line x1="150" y1="96" x2="240" y2="44" />
        <line x1="150" y1="96" x2="210" y2="146" />
        <line x1="60" y1="50" x2="84" y2="140" />
      </g>
      <circle cx="150" cy="96" r="14" fill={color} />
      <circle cx="60" cy="50" r="7" fill="#00C9D8" />
      <circle cx="240" cy="44" r="9" fill="#F47721" />
      <circle cx="210" cy="146" r="6" fill="#835CFF" />
      <circle cx="84" cy="140" r="5" fill="#00C9D8" />
    </svg>
  );
}
