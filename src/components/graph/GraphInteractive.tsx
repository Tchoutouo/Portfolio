'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ProjectDialog } from '@/components/projects/ProjectDialog';
import type { ProjectView } from '@/lib/content/resolve';
import { GraphBox, GraphChips, type GraphLive } from './GraphBox';
import { GraphPanel } from './GraphPanel';
import { FRAME, place, settle, simEdges, step, type SimEdge, type SimNode, type StepOptions } from './physics';
import type { GraphData } from './types';

type Simulation = { nodes: SimNode[]; edges: SimEdge[]; width: number; height: number };
type Drag = { id: string; x0: number; y0: number; moved: boolean };

/** Après un changement de choix, les étiquettes s'ouvrent ou se ferment (0,3 s) : on les remesure. */
const MEASURE_AFTER_SELECT = 450;

/**
 * Graphe vivant (chargé par GraphActivator quand la section approche) : simulation à chaque
 * image tant que le cadre est visible, glisser des nœuds, fiche et fenêtre Détails.
 */
export function GraphInteractive({ data }: { data: GraphData }) {
  const t = useTranslations('home');
  const [selected, setSelected] = useState(data.initial);
  const [dialog, setDialog] = useState<ProjectView | null>(null);

  const box = useRef<HTMLDivElement>(null);
  const nodeEls = useRef(new Map<string, HTMLButtonElement>());
  const lineEls = useRef<(SVGLineElement | null)[]>([]);
  const pulseEls = useRef<(HTMLSpanElement | null)[]>([]);
  const simulation = useRef<Simulation | null>(null);
  const drag = useRef<Drag | null>(null);
  const selectedRef = useRef(data.initial);
  const measureUntil = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  /** Choix fait depuis la fiche : la pastille cliquée disparaît, le focus passe au titre. */
  const focusHeading = useRef(false);

  /** Sous prefers-reduced-motion : recalcule le réseau jusqu'au repos et le dessine (sinon null). */
  const redraw = useRef<(() => void) | null>(null);

  // Avant l'affichage : les étiquettes ont déjà leur nouvelle taille (sans transition sous reduce).
  useLayoutEffect(() => {
    selectedRef.current = selected;
    measureUntil.current = performance.now() + MEASURE_AFTER_SELECT;
    redraw.current?.();
  }, [selected]);

  useEffect(() => {
    if (!focusHeading.current) return;
    focusHeading.current = false;
    heading.current?.focus();
  }, [selected]);

  const pickFromPanel = (id: string) => {
    focusHeading.current = true;
    setSelected(id);
  };

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();

    const measure = (nodes: SimNode[]) => {
      for (const p of nodes) {
        const el = nodeEls.current.get(p.id);
        if (el) {
          p.w = el.offsetWidth;
          p.h = el.offsetHeight;
        }
      }
    };

    /** La simulation à la taille du cadre, créée ou remise à l'échelle ; null si le cadre est masqué. */
    const current = (): Simulation | null => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (!width || !height) return null;
      const sim = simulation.current;
      if (!sim) {
        const nodes = place(data.nodes, { width, height, reduce, phase: () => Math.random() * Math.PI * 2 });
        measure(nodes);
        simulation.current = { nodes, edges: simEdges(nodes, data.edges), width, height };
        return simulation.current;
      }
      if (sim.width !== width || sim.height !== height) {
        // Cadre redimensionné : positions à l'échelle, nouvelles origines et longueurs au repos.
        const homes = place(data.nodes, { width, height, reduce: true, phase: () => 0 });
        sim.nodes.forEach((p, i) => {
          p.x *= width / sim.width;
          p.y *= height / sim.height;
          p.hx = homes[i].hx;
          p.hy = homes[i].hy;
        });
        sim.edges = simEdges(sim.nodes, data.edges);
        sim.width = width;
        sim.height = height;
      }
      return sim;
    };

    const optionsAt = (now: number, sim: Simulation): StepOptions => ({
      t: now - start,
      selected: selectedRef.current,
      width: sim.width,
      height: sim.height,
      amplitude: reduce ? 0 : 12,
      shorten: !reduce,
      held: drag.current?.moved ? drag.current.id : null,
    });

    /** Écrit les positions dans la page : nœuds, liens (repère 1000 × 620), points lumineux. */
    const draw = (sim: Simulation, now: number) => {
      const byId = new Map(sim.nodes.map((p) => [p.id, p]));
      for (const p of sim.nodes) {
        const el = nodeEls.current.get(p.id);
        if (el) {
          el.style.left = `${p.x.toFixed(1)}px`;
          el.style.top = `${p.y.toFixed(1)}px`;
        }
      }
      const chosen = selectedRef.current;
      data.edges.forEach(([a, b], index) => {
        const pa = byId.get(a);
        const pb = byId.get(b);
        if (!pa || !pb) return;
        const line = lineEls.current[index];
        if (line) {
          line.setAttribute('x1', ((pa.x / sim.width) * FRAME.width).toFixed(2));
          line.setAttribute('y1', ((pa.y / sim.height) * FRAME.height).toFixed(2));
          line.setAttribute('x2', ((pb.x / sim.width) * FRAME.width).toFixed(2));
          line.setAttribute('y2', ((pb.y / sim.height) * FRAME.height).toFixed(2));
        }
        const pulse = pulseEls.current[index];
        if (pulse && (a === chosen || b === chosen)) {
          const from = a === chosen ? pa : pb;
          const to = a === chosen ? pb : pa;
          const k = reduce ? 0.5 : ((now - start) * 0.00045 + index * 0.29) % 1;
          pulse.style.left = `${(from.x + (to.x - from.x) * k).toFixed(1)}px`;
          pulse.style.top = `${(from.y + (to.y - from.y) * k).toFixed(1)}px`;
        }
      });
    };

    if (reduce) {
      // Aucune animation : à chaque changement, le réseau est calculé jusqu'au repos, puis dessiné.
      const once = () => {
        const sim = current();
        if (!sim) return;
        measure(sim.nodes);
        settle(sim.nodes, sim.edges, optionsAt(start, sim));
        draw(sim, start);
      };
      redraw.current = once;
      once();
      const resize = new ResizeObserver(once);
      resize.observe(element);
      return () => {
        resize.disconnect();
        redraw.current = null;
      };
    }

    let handle = 0;
    let visible = false;
    const loop = (now: number) => {
      handle = 0;
      if (!visible) return;
      const sim = current();
      if (sim) {
        if (now <= measureUntil.current) measure(sim.nodes);
        step(sim.nodes, sim.edges, optionsAt(now, sim));
        draw(sim, now);
      }
      handle = requestAnimationFrame(loop);
    };
    // La simulation ne tourne que lorsque le cadre est à l'écran.
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      if (visible && !handle) handle = requestAnimationFrame(loop);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(handle);
    };
  }, [data]);

  const live: GraphLive = {
    boxRef: box,
    nodeRef: (id) => (el) => {
      if (el) nodeEls.current.set(id, el);
      else nodeEls.current.delete(id);
    },
    lineRef: (index) => (el) => {
      lineEls.current[index] = el;
    },
    pulseRef: (index) => (el) => {
      pulseEls.current[index] = el;
    },
    onSelect: setSelected,
    onNodePointerDown: (id) => (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      drag.current = { id, x0: event.clientX, y0: event.clientY, moved: false };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event) => {
      const current = drag.current;
      const sim = simulation.current;
      const element = box.current;
      if (!current || !sim || !element) return;
      if (!current.moved && Math.hypot(event.clientX - current.x0, event.clientY - current.y0) < 4) return;
      current.moved = true;
      const rect = element.getBoundingClientRect();
      const p = sim.nodes.find((node) => node.id === current.id);
      if (p) {
        p.x = event.clientX - rect.left - element.clientLeft;
        p.y = event.clientY - rect.top - element.clientTop;
      }
      redraw.current?.();
    },
    onPointerUp: () => {
      const current = drag.current;
      drag.current = null;
      if (!current) return;
      setSelected(current.id);
      // Lâché, le nœud regagne sa place (comme dans la maquette) ; sous reduce, sans glisser.
      redraw.current?.();
    },
  };

  const open = (project: ProjectView, trigger: HTMLElement) => {
    trigger.focus();
    setDialog(project);
  };

  return (
    <>
      <GraphChips data={data} selected={selected} live={live} />
      <div className="flex items-stretch gap-6">
        <GraphBox data={data} selected={selected} live={live} />
        <GraphPanel data={data} selected={selected} onSelect={pickFromPanel} onOpen={open} headingRef={heading} />
      </div>
      <span className="text-[13px] text-muted">{t('relTip')}</span>
      <ProjectDialog project={dialog} open={dialog !== null} onClose={() => setDialog(null)} placeholders={data.placeholders} />
    </>
  );
}
