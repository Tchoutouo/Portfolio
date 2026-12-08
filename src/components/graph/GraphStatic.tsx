import { getLocale, getTranslations } from 'next-intl/server';
import { Reveal } from '@/components/ui/Reveal';
import { SectionTitle } from '@/components/ui/SectionTitle';
import type { Locale } from '@/i18n/routing';
import { SHOW_PLACEHOLDERS } from '@/lib/content/missing';
import { getHome, getProject, type ProjectView } from '@/lib/content/resolve';
import { GraphActivator } from './GraphActivator';
import { GraphBox, GraphChips } from './GraphBox';
import { GraphPanel } from './GraphPanel';
import { neighbors } from './physics';
import type { GraphData, GraphNodeView } from './types';

/** Nœud choisi d'office, comme dans la maquette. */
const INITIAL = 'goo';

/**
 * Section #relations de l'accueil (Home.dc.html). Le serveur rend le graphe immobile, la fiche
 * du nœud choisi d'office et la liste des petits écrans ; GraphActivator charge ensuite le
 * graphe vivant à l'approche.
 */
export async function GraphStatic() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('home');
  const { graph } = getHome(locale);

  const nodes: GraphNodeView[] = graph.nodes.map((node) => ({
    id: node.id,
    type: node.type,
    x: node.x,
    y: node.y,
    label: node.label,
    desc: node.desc ?? null,
    icon: node.icon,
    monogram: node.monogram,
    project: node.project,
  }));
  const projects: Record<string, ProjectView> = {};
  for (const node of nodes) {
    const project = node.project ? getProject(locale, node.project) : null;
    if (node.project && project) projects[node.project] = project;
  }
  const data: GraphData = {
    nodes,
    edges: graph.edges.map(([a, b]) => [a, b]),
    projects,
    initial: nodes.some((node) => node.id === INITIAL) ? INITIAL : (nodes[0]?.id ?? ''),
    placeholders: SHOW_PLACEHOLDERS,
  };

  // Petits écrans : chaque domaine, ses projets, et les technologies du domaine et de ses projets.
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const of = (id: string, type: GraphNodeView['type']) =>
    [...neighbors(id, data.edges)].flatMap((other) => (byId.get(other)?.type === type ? [other] : []));
  const domains = nodes
    .filter((node) => node.type === 'domain')
    .map((domain) => {
      const projectIds = of(domain.id, 'project');
      const techIds = new Set(of(domain.id, 'tech'));
      for (const project of projectIds) for (const tech of of(project, 'tech')) techIds.add(tech);
      const labels = (ids: Iterable<string>) => [...ids].map((id) => byId.get(id)?.label ?? id).join(', ');
      return { id: domain.id, label: domain.label, projects: labels(projectIds), techs: labels(techIds) };
    });

  const header = (
    <div className="flex flex-col items-center gap-4.5 text-center">
      <SectionTitle id="relations-titre" title={t('relTitle')} />
      <p className="m-0 max-w-[42em] text-[17px] leading-[1.6] text-muted">{t('relIntro')}</p>
    </div>
  );

  const mobile = (
    <div className="yv-show-sm flex-col gap-3">
      {domains.map((domain) => (
        <Reveal key={domain.id} className="flex flex-col gap-2.5 rounded-[16px] border border-hair bg-[image:var(--card)] p-4.5">
          <h3 className="m-0 flex items-center gap-2.5 font-display text-[19px] font-semibold text-accent">
            <span className="h-3 w-3 rounded-[3px] bg-orange" aria-hidden="true" />
            {domain.label}
          </h3>
          {domain.projects ? (
            <span className="text-[15px] leading-[1.55]">
              <span className="text-muted">{t('mProjects')}</span>
              {domain.projects}
            </span>
          ) : null}
          <span className="text-[15px] leading-[1.55]">
            <span className="text-muted">{t('mTechs')}</span>
            {domain.techs}
          </span>
        </Reveal>
      ))}
    </div>
  );

  return (
    <GraphActivator header={header} mobile={mobile} data={data}>
      <GraphChips data={data} selected={data.initial} />
      <div className="flex items-stretch gap-6">
        <GraphBox data={data} selected={data.initial} />
        <GraphPanel data={data} selected={data.initial} />
      </div>
      <span className="text-[13px] text-muted">{t('relTip')}</span>
    </GraphActivator>
  );
}
