import { describe, expect, it } from 'vitest';
import { getBlog, getCareer, getCaseStudy, getHome, getProfile, getProject, getProjects, getPublications } from '@/lib/content/resolve';

// Deuxième argument : afficher les emplacements (développement) ou non (production).
const PROD = false;
const DEV = true;

describe('projets', () => {
  it('donnent la vue d’une langue, champs communs et textes au même niveau', () => {
    const goo = getProject('en', 'goo-ai', PROD);
    expect(goo).toMatchObject({
      slug: 'goo-ai',
      category: 'ia',
      title: 'GOO AI',
      kind: 'AI assistant for the Kagoo ERP',
      role: 'Architect, from strategy to production',
    });
    expect(goo).not.toHaveProperty('fr');
    expect(goo).not.toHaveProperty('en');
  });

  it('remplacent une valeur manquante par null en production et par son emplacement en développement', () => {
    expect(getProject('fr', 'kagoo-os', PROD)?.role).toBeNull();
    expect(getProject('fr', 'kagoo-os', DEV)?.role).toBe('[à préciser]');
  });

  it('retirent d’une phrase le fragment manquant en production', () => {
    expect(getProject('fr', 'bailleurnet', PROD)?.summary).toBe(
      'Application web développée de bout en bout : API Laravel côté serveur, interface Angular 18 côté client.',
    );
    expect(getProject('fr', 'bailleurnet', DEV)?.summary).toBe(
      'Application web développée de bout en bout : API Laravel côté serveur, interface Angular 18 côté client. [Fonctionnalités à préciser]',
    );
  });

  it('traduisent aussi les libellés de technologies', () => {
    const labels = (locale: 'fr' | 'en') => getProject(locale, 'evcharginggis', PROD)?.stack.map((s) => s.label);
    expect(labels('fr')).toContain('SIG');
    expect(labels('en')).toContain('GIS');
  });

  it('sont 16, et un slug inconnu ne donne rien', () => {
    expect(getProjects('fr', PROD)).toHaveLength(16);
    expect(getProject('fr', 'inconnu', PROD)).toBeNull();
  });
});

describe('études de cas', () => {
  it('gardent une note d’architecture complète en production', () => {
    expect(getCaseStudy('en', 'goo-ai', PROD)?.archNote).toBe('Component overview.');
    expect(getCaseStudy('fr', 'projet-inconnu', PROD)).toBeNull();
  });
});

describe('publications', () => {
  it('retirent en production l’article sans titre', () => {
    expect(getPublications('fr', PROD).publications.map((p) => p.id)).toEqual(['egc-2027', 'pfia-2026']);
    expect(getPublications('fr', DEV).publications).toHaveLength(3);
  });

  it('masquent la référence BibTeX incomplète en production', () => {
    expect(getPublications('fr', PROD).publications.every((p) => p.bibtex === null)).toBe(true);
  });
});

describe('parcours', () => {
  it('masque une date inconnue et garde le reste de la ligne', () => {
    const { research, experience, education } = getCareer('fr', PROD);
    expect(research).toHaveLength(7);
    expect(experience).toHaveLength(6);
    expect(research.find((r) => r.id === 'kg-builder')?.date).toBeNull();
    expect(research.find((r) => r.id === 'kg-builder')?.title).toBe('KG-Builder');
    expect(education[0].place).toBe('Cameroun');
  });
});

describe('accueil', () => {
  it('range les projets phares dans l’ordre de la maquette, avec leur largeur', () => {
    const home = getHome('fr', PROD);
    expect(home.featured.map((p) => `${p.slug}:${p.featured?.span}`)).toEqual([
      'kagoo-os:2',
      'goo-ai:1',
      'onboarding-kagoo:1',
      'utecq-academy:1',
      'solvilo:2',
    ]);
    expect(home.otherProjects.map((p) => p.title)).toEqual([
      'KG-Builder',
      'Agent-DMS',
      'BailleurNet',
      'Expérience patient',
      'SmartEventAI',
      'ForensicAI V9',
    ]);
    expect(home.stats.map((s) => s.value)).toEqual([6, 15, 2]);
  });
});

describe('profil', () => {
  it('n’expose en production que les coordonnées connues', () => {
    const profile = getProfile('en', PROD);
    expect(profile.contactEmail).toBe('yvantchoutouo13@gmail.com');
    expect(profile.proEmail).toBeNull();
    expect(profile.cv).toBeNull();
    expect(profile.scholar).toBeNull();
  });
});

describe('blog', () => {
  it('en production, ni carte à la une ni carte d’emplacement', () => {
    const blog = getBlog('fr', false);
    expect(blog.featured).toBeNull();
    expect(blog.placeholders).toEqual([]);
  });

  it('en développement, la carte à la une et les six cartes de la maquette', () => {
    const blog = getBlog('fr', true);
    expect(blog.featured).toEqual({
      theme: 'agents',
      title: "[Titre de l'article à rédiger]",
      excerpt: '[Résumé en deux lignes : le problème traité et ce que le lecteur apprend.]',
      meta: '[Date] · [x] min de lecture',
    });
    expect(blog.placeholders.map((card) => card.theme)).toEqual(['agents', 'genai', 'research', 'dev', 'teaching', 'agents']);
    expect(getBlog('en', true).placeholders[0]?.meta).toBe('[Date] · [x] min read');
  });

  it('chaque thème a sa couleur', () => {
    expect(getBlog('fr', false).colors).toEqual({ agents: '#F47721', genai: '#C6F15B', research: '#00C9D8', dev: '#835CFF', teaching: '#C6F15B' });
  });
});
