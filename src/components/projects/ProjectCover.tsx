import Image from 'next/image';
import kagoo from '@/assets/kagoo.jpg';
import solvilo from '@/assets/solvilo.jpg';
import type { ProjectCover as Cover } from '@/lib/content/schemas';

const IMAGES = { kagoo, solvilo } as const;

type Props = {
  cover: Cover;
  accent: string;
  /** `card` : tuile de carte (320 × 240) ; `dialog` : bandeau de la fenêtre « Détails » (640 × 200). */
  variant?: 'card' | 'dialog';
  /** Largeurs d'affichage, pour le choix de la source de l'image. */
  sizes?: string;
  /** Image de la zone visible au chargement (LCP) : préchargée depuis l'en-tête, en priorité haute. */
  preload?: boolean;
  /**
   * Image en haut d'une liste (première carte) : chargée sans attendre le défilement, en priorité
   * haute, mais sans préchargement (selon la largeur, elle n'est pas toujours le LCP).
   */
  eager?: boolean;
};

/**
 * Visuel d'un projet : la capture quand elle existe, sinon un motif (graphe, blocs, vision).
 * Décoratif : le titre du projet est donné à côté.
 */
export function ProjectCover({ cover, accent, variant = 'card', sizes = '(max-width: 759px) 80vw, 600px', preload = false, eager = false }: Props) {
  if (cover.type === 'image') {
    return (
      <Image
        src={IMAGES[cover.image]}
        alt=""
        fill
        sizes={sizes}
        preload={preload}
        // Next 16 ne déduit plus la priorité de `preload` : sans elle, l'image part en priorité basse.
        fetchPriority={preload || eager ? 'high' : undefined}
        loading={eager && !preload ? 'eager' : undefined}
        placeholder="blur"
        className="object-cover"
        style={{ objectPosition: variant === 'dialog' ? '50% 12%' : '50% 0%' }}
      />
    );
  }
  if (variant === 'dialog') return <DialogMotif accent={accent} />;
  if (cover.motif === 'graph') return <GraphMotif accent={accent} transform={cover.transform} />;
  if (cover.motif === 'blocks') return <BlocksMotif accent={accent} />;
  return <VisionMotif accent={accent} />;
}

function GraphMotif({ accent, transform }: { accent: string; transform?: string }) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g style={{ transform: transform ?? 'none' }}>
        <g stroke="#B5C2C4" strokeWidth="1.2" opacity="0.35">
          <line x1="60" y1="70" x2="160" y2="120" />
          <line x1="160" y1="120" x2="250" y2="60" />
          <line x1="160" y1="120" x2="210" y2="190" />
          <line x1="250" y1="60" x2="280" y2="150" />
          <line x1="210" y1="190" x2="280" y2="150" />
          <line x1="60" y1="70" x2="80" y2="180" />
          <line x1="80" y1="180" x2="160" y2="120" />
        </g>
        <g stroke={accent} strokeWidth="2.5">
          <line x1="160" y1="120" x2="250" y2="60" />
          <line x1="160" y1="120" x2="210" y2="190" />
        </g>
        <circle cx="60" cy="70" r="6" fill="#00C9D8" />
        <circle cx="160" cy="120" r="17" fill={accent} />
        <circle cx="250" cy="60" r="8" fill="#F47721" />
        <circle cx="210" cy="190" r="8" fill="#00C9D8" />
        <circle cx="280" cy="150" r="9" fill="#835CFF" />
        <circle cx="80" cy="180" r="6" fill="#B5C2C4" />
      </g>
    </svg>
  );
}

function BlocksMotif({ accent }: { accent: string }) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g fill="#B5C2C4" opacity="0.2">
        <rect x="44" y="44" width="70" height="152" rx="8" />
        <rect x="128" y="44" width="148" height="18" rx="5" />
        <rect x="128" y="74" width="104" height="18" rx="5" />
        <rect x="128" y="134" width="80" height="18" rx="5" />
      </g>
      <rect x="128" y="104" width="134" height="18" rx="5" fill={accent} />
      <polyline points="128,192 158,176 188,182 218,164 248,170 276,150" fill="none" stroke="#00C9D8" strokeWidth="2" />
      <circle cx="79" cy="76" r="14" fill={accent} opacity="0.9" />
      <g fill="#B5C2C4" opacity="0.35">
        <rect x="58" y="106" width="42" height="6" rx="3" />
        <rect x="58" y="120" width="32" height="6" rx="3" />
        <rect x="58" y="134" width="38" height="6" rx="3" />
      </g>
    </svg>
  );
}

const GRID = [40, 80, 120, 160, 200, 240, 280];

function VisionMotif({ accent }: { accent: string }) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g stroke="#B5C2C4" strokeWidth="1" opacity="0.14">
        {GRID.slice(0, 5).map((y) => (
          <line key={`h${y}`} x1="0" y1={y} x2="320" y2={y} />
        ))}
        {GRID.map((x) => (
          <line key={`v${x}`} x1={x} y1="0" x2={x} y2="240" />
        ))}
      </g>
      <circle cx="160" cy="120" r="40" fill="none" stroke="#00C9D8" strokeWidth="1.5" opacity="0.8" />
      <circle cx="160" cy="120" r="9" fill={accent} />
      <g fill="none" stroke={accent} strokeWidth="3" strokeLinecap="round">
        <polyline points="100,78 100,60 118,60" />
        <polyline points="202,60 220,60 220,78" />
        <polyline points="220,162 220,180 202,180" />
        <polyline points="118,180 100,180 100,162" />
      </g>
    </svg>
  );
}

function DialogMotif({ accent }: { accent: string }) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 640 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g stroke="#B5C2C4" strokeWidth="1.2" opacity="0.35">
        <line x1="120" y1="60" x2="300" y2="110" />
        <line x1="300" y1="110" x2="470" y2="50" />
        <line x1="300" y1="110" x2="390" y2="170" />
        <line x1="470" y1="50" x2="560" y2="140" />
        <line x1="390" y1="170" x2="560" y2="140" />
        <line x1="120" y1="60" x2="170" y2="160" />
        <line x1="170" y1="160" x2="300" y2="110" />
      </g>
      <g stroke={accent} strokeWidth="2.5">
        <line x1="300" y1="110" x2="470" y2="50" />
        <line x1="300" y1="110" x2="390" y2="170" />
      </g>
      <circle cx="120" cy="60" r="8" fill="#00C9D8" />
      <circle cx="300" cy="110" r="20" fill={accent} />
      <circle cx="470" cy="50" r="10" fill="#F47721" />
      <circle cx="390" cy="170" r="10" fill="#00C9D8" />
      <circle cx="560" cy="140" r="11" fill="#835CFF" />
      <circle cx="170" cy="160" r="7" fill="#B5C2C4" />
    </svg>
  );
}
