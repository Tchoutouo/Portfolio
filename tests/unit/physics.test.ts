import { describe, expect, it } from 'vitest';
import { graphEdges } from '@content/graph';
import { neighbors, place, settle, simEdges, step, type SimNode, type StepOptions } from '@/components/graph/physics';

const node = (id: string, x: number, y: number, extra: Partial<SimNode> = {}): SimNode => ({
  id,
  x,
  y,
  vx: 0,
  vy: 0,
  hx: x,
  hy: y,
  w: 80,
  h: 36,
  ph: 0,
  ...extra,
});

const options = (extra: Partial<StepOptions> = {}): StepOptions => ({
  t: 0,
  selected: null,
  width: 1000,
  height: 620,
  amplitude: 0,
  shorten: true,
  held: null,
  ...extra,
});

/** 60 pas par seconde, comme requestAnimationFrame. */
function run(nodes: SimNode[], edges: ReturnType<typeof simEdges>, frames: number, extra: Partial<StepOptions> = {}) {
  for (let frame = 0; frame < frames; frame++) step(nodes, edges, options({ t: frame * 16, ...extra }));
}

describe('step', () => {
  it('deux nœuds superposés s’écartent jusqu’aux marges (12 px en largeur ou 10 px en hauteur)', () => {
    // Même position d'origine : les ressorts les rapprochent, la résolution des chevauchements les sépare.
    const a = node('a', 500, 300);
    const b = node('b', 500, 300);
    run([a, b], [], 120);
    const gapX = Math.abs(a.x - b.x) - (a.w + b.w) / 2;
    const gapY = Math.abs(a.y - b.y) - (a.h + b.h) / 2;
    expect(Math.max(gapX - 12, gapY - 10)).toBeGreaterThan(-1);
  });

  it('un nœud hors du cadre y revient, à 8 px du bord', () => {
    const p = node('p', -200, 900);
    step([p], [], options());
    expect(p.x).toBe(p.w / 2 + 8);
    expect(p.y).toBe(620 - p.h / 2 - 8);
  });

  it('sans dérive ni raccourci, des nœuds partis de leur origine n’en bougent pas', () => {
    const nodes = [node('a', 300, 200), node('b', 600, 400)];
    run(nodes, simEdges(nodes, [['a', 'b']]), 60, { selected: 'a', shorten: false });
    expect(nodes.map(({ x, y }) => [x, y])).toEqual([
      [300, 200],
      [600, 400],
    ]);
  });

  it('avec la dérive (amplitude 12), un nœud quitte son origine sans s’en éloigner de plus de 12 px', () => {
    const p = node('p', 500, 300);
    let farthest = 0;
    for (let frame = 1; frame <= 600; frame++) {
      step([p], [], options({ t: frame * 16, amplitude: 12 }));
      farthest = Math.max(farthest, Math.hypot(p.x - p.hx, p.y - p.hy));
    }
    expect(farthest).toBeGreaterThan(2);
    expect(farthest).toBeLessThanOrEqual(12 * Math.SQRT2);
  });

  it('un lien en évidence se raccourcit, sans descendre sous 0,8 × sa longueur', () => {
    const nodes = [node('a', 300, 300), node('b', 700, 300)];
    const edges = simEdges(nodes, [['a', 'b']]);
    run(nodes, edges, 600, { selected: 'a' });
    const distance = Math.hypot(nodes[1].x - nodes[0].x, nodes[1].y - nodes[0].y);
    expect(distance).toBeLessThan(400 * 0.95);
    expect(distance).toBeGreaterThan(400 * 0.8);
  });

  it('le nœud tenu par le glisser ne bouge pas ; l’autre lui laisse la place', () => {
    const held = node('held', 500, 300, { hx: 100, hy: 100 });
    const other = node('other', 510, 300);
    step([held, other], [], options({ held: 'held' }));
    expect([held.x, held.y]).toEqual([500, 300]);
    expect(Math.abs(other.y - held.y)).toBeGreaterThan(5);
  });
});

describe('settle', () => {
  // Sous prefers-reduced-motion, le réseau est calculé d'un coup jusqu'au repos, puis dessiné une fois.
  const crowd = () => [node('a', 500, 300), node('b', 520, 300), node('c', 540, 310, { w: 120 })];

  it('pousse le calcul jusqu’au repos : un pas de plus ne déplace plus rien', () => {
    const nodes = crowd();
    const edges = simEdges(nodes, [
      ['a', 'b'],
      ['b', 'c'],
    ]);
    const steps = settle(nodes, edges, options({ selected: 'a' }));
    expect(steps).toBeGreaterThan(1);
    const before = nodes.map(({ x, y }) => [x, y]);
    step(nodes, edges, options({ selected: 'a' }));
    nodes.forEach((p, i) => expect(Math.hypot(p.x - before[i][0], p.y - before[i][1])).toBeLessThan(0.05));
  });

  it('s’arrête au nombre de pas permis', () => {
    expect(settle(crowd(), [], options(), 3)).toBe(3);
  });

  it('un réseau déjà au repos ne fait qu’un pas', () => {
    const nodes = [node('a', 300, 200), node('b', 600, 400)];
    expect(settle(nodes, [], options())).toBe(1);
    expect(nodes.map(({ x, y }) => [x, y])).toEqual([
      [300, 200],
      [600, 400],
    ]);
  });
});

describe('simEdges', () => {
  it('donne à chaque lien sa longueur d’origine et ignore un lien vers un nœud absent', () => {
    const nodes = [node('a', 0, 0), node('b', 300, 400)];
    expect(simEdges(nodes, [['a', 'b'], ['a', 'z']])).toEqual([{ a: 'a', b: 'b', length: 500 }]);
  });
});

describe('place', () => {
  const frame = [
    { id: 'a', x: 1000, y: 0 },
    { id: 'b', x: 500, y: 310 },
  ];

  it('ramène le repère 1000 × 620 à la taille du cadre', () => {
    const [a] = place(frame, { width: 500, height: 310, reduce: true, phase: () => 0 });
    expect([a.hx, a.hy]).toEqual([500, 0]);
  });

  it('sous reduce, chaque nœud part de son origine ; sinon, à 55 % du chemin depuis le centre', () => {
    const [still] = place(frame, { width: 1000, height: 620, reduce: true, phase: () => 0 });
    expect([still.x, still.y]).toEqual([1000, 0]);
    const [moving] = place(frame, { width: 1000, height: 620, reduce: false, phase: () => 0 });
    expect(moving.x).toBeCloseTo(500 + 500 * 0.55);
    expect(moving.y).toBeCloseTo(310 - 310 * 0.55);
  });
});

describe('neighbors', () => {
  it('donne les domaines et technologies reliés à un projet', () => {
    expect(neighbors('kagoo', graphEdges)).toEqual(new Set(['d-web', 'd-ops', 't-laravel', 't-maria', 't-docker']));
  });

  it('un nœud sans lien n’a pas de voisin', () => {
    expect(neighbors('inconnu', graphEdges)).toEqual(new Set());
  });
});
