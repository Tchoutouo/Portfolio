// Simulation du graphe des relations, portée de `_tick` (Home.dc.html). Pure : aucun accès au DOM.
// Les nœuds sont des étiquettes rectangulaires (w × h mesurés dans la page), en pixels du cadre.

/** Repère des positions d'origine du contenu (content/graph.ts). */
export const FRAME = { width: 1000, height: 620 } as const;

export type SimNode = {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Position d'origine, en pixels du cadre. */
  hx: number;
  hy: number;
  /** Boîte de l'étiquette, mesurée dans la page. */
  w: number;
  h: number;
  /** Phase de la dérive sinusoïdale. */
  ph: number;
};

export type Edge = readonly [string, string];
export type SimEdge = { a: string; b: string; length: number };

export type StepOptions = {
  /** Millisecondes écoulées depuis le début, pour la dérive. */
  t: number;
  /** Nœud choisi : ses liens sont en évidence. */
  selected: string | null;
  width: number;
  height: number;
  /** Amplitude de la dérive : 12, ou 0 sous prefers-reduced-motion. */
  amplitude: number;
  /** Raccourcir les liens en évidence (0,8 × leur longueur) ; non sous prefers-reduced-motion. */
  shorten: boolean;
  /** Nœud tenu par le glisser : il ne bouge que sous le pointeur. */
  held: string | null;
};

const HOME_SPRING = 0.012;
const EDGE_SPRING = 0.008;
const EDGE_SPRING_HIGHLIGHT = 0.014;
const HIGHLIGHT_LENGTH = 0.8;
const DAMPING = 0.84;
const OVERLAP_PASSES = 3;
const GAP_X = 12;
const GAP_Y = 10;
const EDGE_MARGIN = 8;

/** Voisins d'un nœud : les autres extrémités de ses liens. */
export function neighbors(id: string, edges: readonly Edge[]): Set<string> {
  const out = new Set<string>();
  for (const [a, b] of edges) {
    if (a === id) out.add(b);
    if (b === id) out.add(a);
  }
  return out;
}

/** Liens avec leur longueur au repos : la distance entre les positions d'origine. */
export function simEdges(nodes: readonly SimNode[], edges: readonly Edge[]): SimEdge[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  return edges.flatMap(([a, b]) => {
    const pa = byId.get(a);
    const pb = byId.get(b);
    return pa && pb ? [{ a, b, length: Math.hypot(pa.hx - pb.hx, pa.hy - pb.hy) }] : [];
  });
}

type PlaceOptions = { width: number; height: number; reduce: boolean; phase: (id: string) => number };

/**
 * Nœuds de départ dans un cadre de `width` × `height` pixels. Sans réduction des animations,
 * ils partent à 55 % du chemin depuis le centre et s'ouvrent vers leur place.
 */
export function place(frame: readonly { id: string; x: number; y: number }[], options: PlaceOptions): SimNode[] {
  const { width, height, reduce } = options;
  return frame.map(({ id, x, y }) => {
    const hx = (x / FRAME.width) * width;
    const hy = (y / FRAME.height) * height;
    return {
      id,
      x: reduce ? hx : width / 2 + (hx - width / 2) * 0.55,
      y: reduce ? hy : height / 2 + (hy - height / 2) * 0.55,
      vx: 0,
      vy: 0,
      hx,
      hy,
      w: 80,
      h: 36,
      ph: options.phase(id),
    };
  });
}

/** Un pas de simulation, sur place : ressorts, amortissement, chevauchements, cadre. */
export function step(nodes: SimNode[], edges: readonly SimEdge[], options: StepOptions): void {
  const { t, selected, width, height, amplitude, shorten, held } = options;
  const index = new Map(nodes.map((node, i) => [node.id, i]));
  const fx = new Float64Array(nodes.length);
  const fy = new Float64Array(nodes.length);

  // Ressort vers l'origine, qui dérive lentement sur une courbe de Lissajous.
  nodes.forEach((p, i) => {
    const tx = p.hx + Math.sin(t * 0.00055 + p.ph) * amplitude;
    const ty = p.hy + Math.cos(t * 0.00047 + p.ph * 1.3) * amplitude * 0.8;
    fx[i] += (tx - p.x) * HOME_SPRING;
    fy[i] += (ty - p.y) * HOME_SPRING;
  });

  // Ressorts des liens ; ceux du nœud choisi tirent plus fort, vers une longueur plus courte.
  for (const edge of edges) {
    const ia = index.get(edge.a);
    const ib = index.get(edge.b);
    if (ia === undefined || ib === undefined) continue;
    const pa = nodes[ia];
    const pb = nodes[ib];
    const dx = pb.x - pa.x;
    const dy = pb.y - pa.y;
    const d = Math.hypot(dx, dy) || 1;
    const highlighted = edge.a === selected || edge.b === selected;
    const length = edge.length * (highlighted && shorten ? HIGHLIGHT_LENGTH : 1);
    const f = (d - length) * (highlighted ? EDGE_SPRING_HIGHLIGHT : EDGE_SPRING);
    fx[ia] += (dx / d) * f;
    fy[ia] += (dy / d) * f;
    fx[ib] -= (dx / d) * f;
    fy[ib] -= (dy / d) * f;
  }

  nodes.forEach((p, i) => {
    if (p.id === held) {
      p.vx = 0;
      p.vy = 0;
      return;
    }
    p.vx = (p.vx + fx[i]) * DAMPING;
    p.vy = (p.vy + fy[i]) * DAMPING;
    p.x += p.vx;
    p.y += p.vy;
  });

  // Chevauchements : chaque passe écarte deux étiquettes de la moitié de leur recouvrement,
  // sur l'axe le moins recouvert ; le nœud tenu ne cède pas.
  for (let pass = 0; pass < OVERLAP_PASSES; pass++) {
    for (let i = 0; i < nodes.length; i++) {
      const p = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const q = nodes[j];
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const ox = (p.w + q.w) / 2 + GAP_X - Math.abs(dx);
        const oy = (p.h + q.h) / 2 + GAP_Y - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        const kp = held === p.id ? 0 : held === q.id ? 1 : 0.5;
        const kq = 1 - kp;
        if (ox < oy) {
          const s = (dx >= 0 ? 1 : -1) * ox * 0.5;
          p.x -= s * kp;
          q.x += s * kq;
          p.vx *= 0.7;
          q.vx *= 0.7;
        } else {
          const s = (dy >= 0 ? 1 : -1) * oy * 0.5;
          p.y -= s * kp;
          q.y += s * kq;
          p.vy *= 0.7;
          q.vy *= 0.7;
        }
      }
    }
  }

  for (const p of nodes) {
    const mx = p.w / 2 + EDGE_MARGIN;
    const my = p.h / 2 + EDGE_MARGIN;
    p.x = Math.max(mx, Math.min(width - mx, p.x));
    p.y = Math.max(my, Math.min(height - my, p.y));
  }
}

/** En deçà de ce déplacement (px) d'un pas à l'autre, le réseau est au repos. */
const REST = 0.05;

/**
 * Enchaîne les pas jusqu'au repos, ou jusqu'à `maxSteps`, et rend le nombre de pas faits.
 * Sert sous prefers-reduced-motion : le réseau est dessiné une fois, déjà en place.
 */
export function settle(nodes: SimNode[], edges: readonly SimEdge[], options: StepOptions, maxSteps = 300): number {
  const previous = new Float64Array(nodes.length * 2);
  for (let count = 1; count <= maxSteps; count++) {
    nodes.forEach((p, i) => {
      previous[i * 2] = p.x;
      previous[i * 2 + 1] = p.y;
    });
    step(nodes, edges, options);
    const moved = nodes.reduce((most, p, i) => Math.max(most, Math.hypot(p.x - previous[i * 2], p.y - previous[i * 2 + 1])), 0);
    if (moved < REST) return count;
  }
  return maxSteps;
}
