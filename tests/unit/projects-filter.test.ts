import { describe, expect, it } from 'vitest';
import { content } from '@content/index';
import { filterProjects, visibleFilters } from '@/lib/projects-filter';

const projects = content.projects;

describe('filterProjects', () => {
  it('« Tous » garde les 16 projets, dans l’ordre du contenu', () => {
    const all = filterProjects(projects, 'all');
    expect(all).toHaveLength(16);
    expect(all.map((p) => p.slug)).toEqual(projects.map((p) => p.slug));
  });

  it('« IA » garde les 7 projets d’IA', () => {
    const ia = filterProjects(projects, 'ia');
    expect(ia).toHaveLength(7);
    expect(ia.every((p) => p.category === 'ia')).toBe(true);
  });

  it('chaque catégorie garde les siens : 3 ERP et SaaS, 4 Web, 2 Data', () => {
    expect(filterProjects(projects, 'saas')).toHaveLength(3);
    expect(filterProjects(projects, 'web')).toHaveLength(4);
    expect(filterProjects(projects, 'data')).toHaveLength(2);
  });
});

describe('visibleFilters', () => {
  it('garde tous les filtres, dans l’ordre de la maquette, quand chacun trouve un projet', () => {
    expect(visibleFilters(projects)).toEqual(['all', 'ia', 'saas', 'web', 'data']);
  });

  it('retire un filtre qui ne trouve plus rien', () => {
    const withoutData = projects.filter((p) => p.category !== 'data');
    expect(visibleFilters(withoutData)).toEqual(['all', 'ia', 'saas', 'web']);
  });

  it('sans aucun projet, aucun filtre', () => {
    expect(visibleFilters([])).toEqual([]);
  });
});
