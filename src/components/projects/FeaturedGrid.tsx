'use client';

import { useState, type ReactNode } from 'react';
import type { ProjectView } from '@/lib/content/resolve';
import { ProjectCard } from './ProjectCard';
import { ProjectDialog } from './ProjectDialog';

type Props = {
  projects: ProjectView[];
  placeholders: boolean;
  /** Dernière tuile de la grille (lien vers la page Projets). */
  children?: ReactNode;
};

/** Grille des projets phares et leur fenêtre « Détails ». */
export function FeaturedGrid({ projects, placeholders, children }: Props) {
  const [selected, setSelected] = useState<ProjectView | null>(null);

  // Le déclencheur prend le focus avant l'ouverture (Safari ne le donne pas au clic) :
  // la fenêtre le lui rendra à la fermeture.
  const details = (project: ProjectView, trigger: HTMLElement) => {
    trigger.focus();
    setSelected(project);
  };

  return (
    <>
      <div className="yv-pgrid yv-swipe grid grid-cols-[repeat(4,minmax(0,1fr))] gap-7">
        {projects.map((project, i) => (
          <ProjectCard
            key={project.slug}
            project={project}
            placeholders={placeholders}
            span={project.featured?.span ?? 1}
            delay={(i % 3) * 80}
            onDetails={details}
          />
        ))}
        {children}
      </div>
      <ProjectDialog project={selected} open={selected !== null} onClose={() => setSelected(null)} placeholders={placeholders} />
    </>
  );
}
