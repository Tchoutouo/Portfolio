// Fiche du nœud choisi, à droite du graphe ; région aria-live : le choix d'un nœud y est annoncé.
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { eventAttributes } from '@/lib/analytics';
import type { Ref } from 'react';
import type { ProjectView } from '@/lib/content/resolve';
import { neighbors } from './physics';
import type { GraphData, GraphNodeType } from './types';

const CHIP: Record<GraphNodeType, { background: string; color: string }> = {
  project: { background: '#C6F15B', color: '#101B20' },
  domain: { background: '#F47721', color: '#101B20' },
  tech: { background: 'var(--tech)', color: 'var(--techFg)' },
};

function linkDot(type: GraphNodeType) {
  return {
    borderRadius: type === 'domain' ? 2 : '50%',
    background: type === 'project' ? '#C6F15B' : type === 'domain' ? '#F47721' : 'transparent',
    boxShadow: `inset 0 0 0 1.5px ${type === 'tech' ? 'var(--tech)' : 'transparent'}`,
  };
}

type GraphPanelProps = {
  data: GraphData;
  selected: string;
  /** Rendu interactif : choisir un voisin, ouvrir la fenêtre Détails. Absents : rendu statique. */
  onSelect?: (id: string) => void;
  onOpen?: (project: ProjectView, trigger: HTMLElement) => void;
  /** Titre de la fiche : il reçoit le focus quand un élément de la fiche est choisi. */
  headingRef?: Ref<HTMLHeadingElement>;
};

export function GraphPanel({ data, selected, onSelect, onOpen, headingRef }: GraphPanelProps) {
  const t = useTranslations('home');
  const byId = new Map(data.nodes.map((node) => [node.id, node]));
  const node = byId.get(selected);
  if (!node) return null;
  const project = node.project ? data.projects[node.project] : undefined;
  const desc = node.type === 'project' ? (project?.summary ?? null) : node.desc;
  const links = [...neighbors(selected, data.edges)].flatMap((id) => byId.get(id) ?? []);
  const chipClass =
    'yv-chip inline-flex min-h-9 items-center gap-[7px] rounded-full border border-border bg-transparent px-3 font-sans text-[13px] font-medium text-fg';

  return (
    <aside
      className="box-border flex flex-[0_0_300px] flex-col gap-3.5 rounded-[20px] border border-hair bg-[image:var(--card)] p-6"
      aria-live="polite"
    >
      <span
        className="inline-flex h-6.5 items-center self-start rounded-full px-2.5 text-[12px] font-semibold tracking-[0.06em] uppercase"
        style={CHIP[node.type]}
      >
        {t(`types.${node.type}`)}
      </span>
      <h3 ref={headingRef} tabIndex={-1} className="m-0 font-display text-[28px] leading-[1.1] font-semibold tracking-[-0.02em]">
        {node.label}
      </h3>
      {desc ? <p className="m-0 text-[15px] leading-[1.6] text-muted">{desc}</p> : null}
      <div className="flex flex-col gap-2.5 border-t border-hair pt-3.5">
        <span className="text-[13px] text-muted">{t('linked', { count: links.length })}</span>
        <div className="flex flex-wrap gap-1.5">
          {links.map((link) => {
            const content = (
              <>
                <span className="h-[9px] w-[9px]" aria-hidden="true" style={linkDot(link.type)} />
                {link.label}
              </>
            );
            return onSelect ? (
              <button key={link.id} type="button" className={`${chipClass} cursor-pointer`} onClick={() => onSelect(link.id)}>
                {content}
              </button>
            ) : (
              <span key={link.id} className={chipClass}>
                {content}
              </span>
            );
          })}
        </div>
      </div>
      {project ? (
        onOpen ? (
          <button
            type="button"
            data-focus-key="see-project"
            onClick={(event) => onOpen(project, event.currentTarget)}
            className="yv-btn yv-primary mt-auto h-11 cursor-pointer self-start rounded-full border-none bg-lime px-5 font-sans text-[14px] font-semibold text-ink"
          >
            {t('seeProject')}
          </button>
        ) : (
          // Avant le chargement du graphe (ou sans JavaScript) : la page du projet.
          <Link
            data-focus-key="see-project"
            href={{ pathname: '/projets/[slug]', params: { slug: project.slug } }}
            {...eventAttributes('case_study_open', { slug: project.slug, location: 'graph' })}
            className="yv-btn yv-primary mt-auto inline-flex h-11 items-center self-start rounded-full bg-lime px-5 text-[14px] font-semibold text-ink no-underline"
          >
            {t('seeProject')}
          </Link>
        )
      ) : null}
    </aside>
  );
}
