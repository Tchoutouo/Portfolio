// Affichage du graphe, partagé par le rendu statique (serveur) et le rendu interactif (client) :
// mêmes nœuds, mêmes liens, mêmes couleurs ; seul le second les fait bouger.
import { useTranslations } from 'next-intl';
import type { CSSProperties, PointerEvent as ReactPointerEvent, Ref } from 'react';
import { iconFill } from '@/components/projects/StackLogo';
import { Icon } from '@/components/ui/Icon';
import { FRAME, neighbors } from './physics';
import type { GraphData, GraphNodeView } from './types';

const LIME = '#C6F15B';
const ORANGE = '#F47721';
const INK = '#101B20';

/** Position d'un point du repère 1000 × 620, en pourcentage du cadre. */
const percent = (x: number, y: number) => ({ left: `${(x / FRAME.width) * 100}%`, top: `${(y / FRAME.height) * 100}%` });

/** Le nœud choisi et ses voisins. */
export function nearOf(selected: string, edges: GraphData['edges']): Set<string> {
  return new Set([selected, ...neighbors(selected, edges)]);
}

function nodeStyle(node: GraphNodeView, isSelected: boolean, near: boolean): { button: CSSProperties; label: CSSProperties } {
  const base: CSSProperties = {
    ...percent(node.x, node.y),
    zIndex: isSelected ? 4 : near ? 3 : 1,
    opacity: near ? 1 : 0.62,
    boxShadow: isSelected ? 'var(--selShadow)' : 'none',
  };
  if (node.type === 'project') {
    return {
      button: {
        ...base,
        height: 40,
        padding: '0 16px',
        borderRadius: 999,
        fontSize: 14,
        fontWeight: 600,
        gap: 0,
        background: near ? LIME : 'var(--surface)',
        color: near ? INK : 'var(--fg)',
        borderColor: isSelected ? 'var(--fg)' : near ? LIME : 'var(--border)',
      },
      label: { maxWidth: 260, opacity: 1 },
    };
  }
  if (node.type === 'domain') {
    return {
      button: {
        ...base,
        height: 40,
        padding: '0 14px',
        borderRadius: 10,
        fontSize: 14,
        fontWeight: 600,
        gap: 0,
        background: near ? ORANGE : 'var(--surface2)',
        color: near ? INK : 'var(--accent)',
        borderColor: isSelected ? 'var(--fg)' : 'var(--accent)',
      },
      label: { maxWidth: 260, opacity: 1 },
    };
  }
  // Technologie : une pastille, dont le nom n'apparaît qu'à côté du nœud choisi.
  return {
    button: {
      ...base,
      height: 34,
      padding: near ? '0 12px 0 6.5px' : '0 6.5px',
      borderRadius: 999,
      fontSize: 13,
      fontWeight: 500,
      gap: near ? 6 : 0,
      background: 'var(--coin)',
      color: 'var(--fg)',
      borderColor: isSelected ? 'var(--fg)' : near ? 'var(--tech)' : 'var(--coinEdge)',
    },
    label: { maxWidth: near ? 170 : 0, opacity: near ? 1 : 0 },
  };
}

/** Branchements du rendu interactif ; absents, le graphe est statique. */
export type GraphLive = {
  boxRef: Ref<HTMLDivElement>;
  nodeRef: (id: string) => Ref<HTMLButtonElement>;
  lineRef: (index: number) => Ref<SVGLineElement>;
  pulseRef: (index: number) => Ref<HTMLSpanElement>;
  onSelect: (id: string) => void;
  onNodePointerDown: (id: string) => (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: () => void;
};

type GraphBoxProps = { data: Pick<GraphData, 'nodes' | 'edges'>; selected: string; live?: GraphLive };

/** Domaines à mettre en avant, et légende des trois sortes de nœuds. */
export function GraphChips({ data, selected, live }: GraphBoxProps) {
  const t = useTranslations('home');
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-2.5">
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('relPick')}>
        {data.nodes
          .filter((node) => node.type === 'domain')
          .map((node) => {
            const on = node.id === selected;
            return (
              <button
                key={node.id}
                type="button"
                data-focus-key={`chip:${node.id}`}
                aria-pressed={on}
                onClick={live ? () => live.onSelect(node.id) : undefined}
                className="yv-chip h-10 cursor-pointer rounded-[10px] px-4 font-sans text-[14px] font-semibold"
                style={{ border: '1px solid var(--accent)', background: on ? ORANGE : 'transparent', color: on ? INK : 'var(--accent)' }}
              >
                {node.label}
              </button>
            );
          })}
      </div>
      <div className="ml-auto flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted" aria-hidden="true">
        <span className="flex items-center gap-2">
          <span className="h-3 w-5.5 rounded-full bg-lime" />
          {t('lgProject')}
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-3.5 rounded-[3px] bg-orange" />
          {t('lgDomain')}
        </span>
        <span className="flex items-center gap-2">
          <span className="box-border h-3.5 w-3.5 rounded-full" style={{ border: '1.5px solid var(--tech)' }} />
          {t('lgTech')}
        </span>
      </div>
    </div>
  );
}

/**
 * Le cadre du graphe : liens (SVG dans le repère 1000 × 620, épaisseur constante), points
 * lumineux sur les liens du nœud choisi, puis les nœuds, de vrais boutons.
 */
export function GraphBox({ data, selected, live }: GraphBoxProps) {
  const t = useTranslations('home');
  const byId = new Map(data.nodes.map((node) => [node.id, node]));
  const near = nearOf(selected, data.edges);

  return (
    <div
      ref={live?.boxRef}
      data-gbox=""
      className="yv-gbox relative h-155 min-w-0 flex-auto overflow-hidden rounded-[20px] border border-hair bg-surface2"
      onPointerMove={live?.onPointerMove}
      onPointerUp={live?.onPointerUp}
      onPointerCancel={live?.onPointerUp}
    >
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {data.edges.map(([a, b], index) => {
          const pa = byId.get(a);
          const pb = byId.get(b);
          if (!pa || !pb) return null;
          const highlighted = a === selected || b === selected;
          return (
            <line
              key={`${a}-${b}`}
              ref={live?.lineRef(index)}
              className="yv-edge"
              x1={pa.x}
              y1={pa.y}
              x2={pb.x}
              y2={pb.y}
              stroke={highlighted ? 'var(--hiEdge)' : 'var(--edge)'}
              strokeWidth={highlighted ? 2 : 1}
              strokeLinecap="round"
              opacity={highlighted ? 1 : 0.55}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </svg>
      {data.edges.map(([a, b], index) => {
        const pa = byId.get(a);
        const pb = byId.get(b);
        if (!pa || !pb) return null;
        const highlighted = a === selected || b === selected;
        return (
          <span
            key={`${a}-${b}`}
            ref={live?.pulseRef(index)}
            aria-hidden="true"
            className="pointer-events-none absolute -mt-1 -ml-1 h-2 w-2 rounded-full bg-[var(--hiEdge)] shadow-[0_0_0_3px_var(--pulseHalo)]"
            style={{ ...percent((pa.x + pb.x) / 2, (pa.y + pb.y) / 2), opacity: highlighted ? 1 : 0 }}
          />
        );
      })}
      {data.nodes.map((node) => {
        const isSelected = node.id === selected;
        const style = nodeStyle(node, isSelected, near.has(node.id));
        return (
          <button
            key={node.id}
            ref={live?.nodeRef(node.id)}
            type="button"
            data-focus-key={`node:${node.id}`}
            aria-pressed={isSelected}
            aria-label={t('nodeLabel', { type: t(`types.${node.type}`), label: node.label })}
            onClick={live ? () => live.onSelect(node.id) : undefined}
            onMouseEnter={live ? () => live.onSelect(node.id) : undefined}
            onPointerDown={live?.onNodePointerDown(node.id)}
            className="yv-node absolute box-border inline-flex [transform:translate(-50%,-50%)] items-center border-[1.5px] border-solid font-sans whitespace-nowrap"
            style={style.button}
          >
            {node.icon ? (
              <Icon name={node.icon} size={18} fill={iconFill(node.icon)} className="flex-[0_0_18px]" />
            ) : node.type === 'tech' ? (
              // Monogramme en contenu CSS : il tient lieu de logo, comme les icônes ; le texte visible
              // reste l'étiquette, que le nom du bouton contient (WCAG 2.5.3).
              <span
                data-monogram={node.monogram}
                className="flex-[0_0_18px] text-center font-display text-[11px] font-bold before:content-[attr(data-monogram)]"
                aria-hidden="true"
              />
            ) : null}
            <span className="yv-lbl" aria-hidden="true" style={style.label}>
              {node.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
