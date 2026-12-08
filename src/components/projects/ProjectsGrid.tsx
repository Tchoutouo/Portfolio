'use client';

import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import type { ProjectView } from '@/lib/content/resolve';
import { filterProjects, visibleFilters, type Filter } from '@/lib/projects-filter';
import { ProjectCard } from './ProjectCard';
import { ProjectDialog } from './ProjectDialog';

type Props = {
  projects: ProjectView[];
  placeholders: boolean;
  /** Titre et introduction de la page, au-dessus des filtres. */
  header: ReactNode;
};

/** Page Projets (Projects.dc.html, #travaux) : filtres, compteur annoncé, grille et fenêtre « Détails ». */
export function ProjectsGrid({ projects, placeholders, header }: Props) {
  const t = useTranslations('projects');
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<ProjectView | null>(null);
  const filters = visibleFilters(projects);
  const shown = filterProjects(projects, filter);

  // Le déclencheur prend le focus avant l'ouverture (Safari ne le donne pas au clic) :
  // la fenêtre le lui rendra à la fermeture.
  const details = (project: ProjectView, trigger: HTMLElement) => {
    trigger.focus();
    setSelected(project);
  };

  return (
    <>
      <div className="flex flex-col items-center gap-4.5 text-center">
        {header}
        {filters.length > 0 ? (
          <div role="group" aria-label={t('pFilter')} className="mt-1 flex flex-wrap justify-center gap-2">
            {filters.map((id) => {
              const on = id === filter;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFilter(id)}
                  className="yv-chip inline-flex h-11 cursor-pointer items-center gap-2 rounded-full px-4.5 font-sans text-[15px] font-medium"
                  style={{
                    border: `1px solid ${on ? '#C6F15B' : 'var(--border)'}`,
                    background: on ? '#C6F15B' : 'transparent',
                    color: on ? '#101B20' : 'var(--fg)',
                  }}
                >
                  {t(`filters.${id}`)}
                  {/* Le nombre se lit sur la carte ; le compteur annonce le résultat du filtre. */}
                  <span className="text-[13px] opacity-80" aria-hidden="true">
                    {filterProjects(projects, id).length}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
        <span role="status" className="text-[14px] text-muted">
          {t('count', { count: shown.length })}
        </span>
      </div>
      <div className="yv-pgrid grid grid-cols-[repeat(4,minmax(0,1fr))] gap-7">
        {shown.map((project, i) => (
          <ProjectCard
            key={project.slug}
            project={project}
            placeholders={placeholders}
            delay={(i % 4) * 70}
            onDetails={details}
            headingLevel="h2"
            eager={i === 0}
          />
        ))}
      </div>
      <ProjectDialog project={selected} open={selected !== null} onClose={() => setSelected(null)} placeholders={placeholders} />
    </>
  );
}
