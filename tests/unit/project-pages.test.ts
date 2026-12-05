import { describe, expect, it } from 'vitest';
import { getProjectPage, nextProject } from '@/lib/content/resolve';

describe('getProjectPage', () => {
  it('une étude de cas donne une page complète, avec son étude', () => {
    const page = getProjectPage('fr', 'kg-builder', false);
    expect(page?.kind).toBe('full');
    if (page?.kind !== 'full') return;
    expect(page.project.title).toBe('KG-Builder');
    expect(page.study.lede).toMatch(/^Transformer du texte en graphe de connaissances/);
  });

  it('un projet sans étude de cas donne une page légère', () => {
    const page = getProjectPage('fr', 'bizen', false);
    expect(page).toEqual({ kind: 'light', project: expect.objectContaining({ slug: 'bizen', title: 'Bizen' }) });
  });

  it('un slug inconnu ne donne rien', () => {
    expect(getProjectPage('fr', 'inconnu', false)).toBeNull();
  });

  it('en production, les champs manquants de l’étude valent null', () => {
    const page = getProjectPage('fr', 'kg-builder', false);
    if (page?.kind !== 'full') throw new Error('étude attendue');
    expect(page.study.context).toBeNull();
    expect(page.study.facts.find((fact) => fact.label === 'Rôle')?.value).toBeNull();
  });
});

describe('nextProject', () => {
  it('une étude de cas renvoie à l’étude suivante, en boucle', () => {
    expect(nextProject('fr', 'kg-builder')).toEqual({ slug: 'goo-ai', title: 'GOO AI' });
    expect(nextProject('fr', 'goo-ai')).toEqual({ slug: 'solvilo', title: 'Solvilo' });
    expect(nextProject('fr', 'solvilo')).toEqual({ slug: 'kg-builder', title: 'KG-Builder' });
  });

  it('une page légère renvoie au projet suivant de la page Projets', () => {
    expect(nextProject('fr', 'bizen')).toEqual({ slug: 'gtsrb-cnn', title: 'GTSRB-CNN' });
    expect(nextProject('fr', 'utecq-academy')).toEqual({ slug: 'solvilo', title: 'Solvilo' });
  });

  it('après le dernier projet, revient au premier', () => {
    expect(nextProject('fr', 'evcharginggis')).toEqual({ slug: 'kagoo-os', title: 'Kagoo OS' });
  });

  it('le titre suit la langue', () => {
    expect(nextProject('en', 'gtsrb-cnn')).toEqual({ slug: 'ontologie-erp-kagoo', title: 'Kagoo ERP ontology' });
  });

  it('un slug inconnu ne donne rien', () => {
    expect(nextProject('fr', 'inconnu')).toBeNull();
  });
});
