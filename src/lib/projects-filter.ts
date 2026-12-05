// Filtres de la page Projets (Projects.dc.html) : « Tous », puis une catégorie de projet.
import type { ProjectCategory } from '@/lib/content/schemas';

export type Filter = 'all' | ProjectCategory;

/** Ordre des filtres de la maquette. */
export const FILTERS: readonly Filter[] = ['all', 'ia', 'saas', 'web', 'data'];

/** Les projets que montre un filtre, dans l'ordre du contenu. */
export function filterProjects<T extends { category: ProjectCategory }>(projects: readonly T[], filter: Filter): T[] {
  return filter === 'all' ? [...projects] : projects.filter((project) => project.category === filter);
}

/** Les filtres qui trouvent au moins un projet : un filtre vide disparaît (spec, contenus manquants). */
export function visibleFilters(projects: readonly { category: ProjectCategory }[]): Filter[] {
  return FILTERS.filter((filter) => filterProjects(projects, filter).length > 0);
}
