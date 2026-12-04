import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { content } from '@content/index';
import { isMissing } from '@/lib/content/missing';
import { contentSchema } from '@/lib/content/schemas';

const { projects, caseStudies, profile, research, experience, education, publications } = content;

/** Toutes les chaînes d'un contenu, hors valeurs manquantes. */
function strings(value: unknown, path = ''): { path: string; text: string }[] {
  if (isMissing(value)) return [];
  if (typeof value === 'string') return [{ path, text: value }];
  if (Array.isArray(value)) return value.flatMap((v, i) => strings(v, `${path}.${i}`));
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([k, v]) => strings(v, path ? `${path}.${k}` : k));
  }
  return [];
}

describe('contenus', () => {
  it('passent tous leur schéma', () => {
    const result = contentSchema.safeParse(content);
    expect(result.success ? [] : result.error.issues.map((i) => `${i.path.join('.')} : ${i.message}`)).toEqual([]);
  });

  it('n’écrivent jamais un emplacement « [..] » en clair : il passe par missing()', () => {
    const leaks = strings(content).filter(({ text }) => /\[[^\]]+\]/.test(text));
    expect(leaks).toEqual([]);
  });
});

describe('projets', () => {
  it('sont 16, avec des slugs uniques et propres', () => {
    expect(projects).toHaveLength(16);
    const slugs = projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(16);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]+$/);
  });

  it('mettent en avant cinq projets, dans l’ordre et la largeur de l’accueil', () => {
    const featured = projects
      .filter((p) => p.featured)
      .sort((a, b) => a.featured!.order - b.featured!.order)
      .map((p) => `${p.slug}:${p.featured!.span}`);
    expect(featured).toEqual(['kagoo-os:2', 'goo-ai:1', 'onboarding-kagoo:1', 'utecq-academy:1', 'solvilo:2']);
  });

  it('se répartissent dans les catégories des filtres', () => {
    const count = (c: string) => projects.filter((p) => p.category === c).length;
    expect([projects.length, count('ia'), count('saas'), count('web'), count('data')]).toEqual([16, 7, 3, 4, 2]);
  });
});

describe('études de cas', () => {
  it('existent pour KG-Builder, GOO AI et Solvilo, chacune menant à la suivante', () => {
    expect(caseStudies.map((c) => c.slug)).toEqual(['kg-builder', 'goo-ai', 'solvilo']);
    expect(caseStudies.map((c) => c.next)).toEqual(['goo-ai', 'solvilo', 'kg-builder']);
  });

  it('correspondent chacune à un projet', () => {
    for (const study of caseStudies) expect(projects.some((p) => p.slug === study.slug)).toBe(true);
  });
});

describe('profil', () => {
  it('utilise l’adresse Gmail tant que l’adresse professionnelle n’est pas configurée', () => {
    expect(profile.contactEmail).toBe('yvantchoutouo13@gmail.com');
    expect(isMissing(profile.proEmail)).toBe(true);
  });
});

describe('parcours et publications', () => {
  it('reprennent les lignes de la maquette', () => {
    expect([research.length, experience.length, education.length]).toEqual([7, 6, 4]);
  });

  it('comptent trois articles, dont le troisième sans titre connu', () => {
    expect(publications).toHaveLength(3);
    const preparation = publications.find((p) => p.status === 'preparation');
    expect(isMissing(preparation?.fr.title)).toBe(true);
  });
});

describe('références internes', () => {
  const slugs = new Set(projects.map((p) => p.slug));

  it('l’accueil cite des projets existants', () => {
    expect(content.otherProjects).toEqual(['kg-builder', 'agent-dms', 'bailleurnet', 'experience-patient', 'smarteventai', 'forensicai-v9']);
    expect(content.otherProjects.filter((s) => !slugs.has(s))).toEqual([]);
  });

  it('les compétences citent des projets existants', () => {
    const used = content.skillCategories.flatMap((c) => c.items.flatMap((i) => i.usedIn ?? []));
    expect(used.filter((s) => !slugs.has(s))).toEqual([]);
  });

  it('le graphe relie des nœuds existants et ses projets existent', () => {
    const ids = new Set(content.graphNodes.map((n) => n.id));
    expect(content.graphEdges.filter(([a, b]) => !ids.has(a) || !ids.has(b))).toEqual([]);
    const projectNodes = content.graphNodes.filter((n) => n.type === 'project');
    expect(projectNodes.filter((n) => !n.project || !slugs.has(n.project))).toEqual([]);
  });
});

describe('fichiers servis', () => {
  it('un CV déclaré par un chemin local existe dans public/', () => {
    for (const value of Object.values(content.profile.cv)) {
      if (typeof value === 'string' && value.startsWith('/')) {
        expect(existsSync(join(process.cwd(), 'public', value)), value).toBe(true);
      }
    }
  });
});

