import { describe, expect, it } from 'vitest';
import { content } from '@content/index';
import { routing } from '@/i18n/routing';
import type { ArticleMeta } from '@/lib/blog';
import { articleCard, homeCard, projectCard } from '@/lib/seo/og';

/** Emplacement d'un contenu manquant (« [à préciser] »). */
const PLACEHOLDER = /\[[^\]\n]{1,80}\]/;

/** Les textes d'une carte (et non sa forme JSON, dont les tableaux s'écrivent aussi entre crochets). */
const texts = (value: unknown): string[] =>
  typeof value === 'string' ? [value] : value !== null && typeof value === 'object' ? Object.values(value).flatMap(texts) : [];

const article: ArticleMeta = {
  slug: 'a',
  title: 'T',
  excerpt: 'E',
  date: '2026-12-05',
  theme: 'agents',
  draft: false,
  readingMinutes: 3,
};

describe('textes des images de partage (ShareImages.dc.html)', () => {
  it('accueil en français : les textes de la maquette', () => {
    expect(homeCard('fr')).toEqual({
      name: 'Yvan Tchoutouo',
      role: 'Ingénieur logiciel et IA',
      tagline: "Des systèmes d'IA, livrés comme du logiciel solide.",
      stats: [
        { value: '+6', label: 'ans' },
        { value: '+15', label: 'projets' },
        { value: '2', label: 'articles' },
      ],
      site: 'yvaltt.com',
    });
  });

  it('accueil en anglais : rôle, accroche et libellés des chiffres traduits', () => {
    const card = homeCard('en');
    expect(card.role).toBe('Software and AI engineer');
    expect(card.tagline).toBe('AI systems, delivered as solid software.');
    expect(card.stats.map((stat) => stat.label)).toEqual(['years', 'projects', 'papers']);
  });

  it('étude de cas : sur-titre, type du projet, quatre technologies et chiffre clé', () => {
    expect(projectCard('fr', 'solvilo')).toEqual({
      kicker: 'Étude de cas',
      title: 'Solvilo',
      subtitle: 'IA · résolution des différends',
      tags: ['Spring Boot', 'FastAPI', 'React', 'Microservices'],
      metric: { value: '8', label: 'modules en ligne, en 4 langues' },
      url: 'yvaltt.com/fr/projets/solvilo',
    });
  });

  it('page légère : « Project », sans chiffre clé, adresse anglaise', () => {
    expect(projectCard('en', 'bizen')).toMatchObject({
      kicker: 'Project',
      title: 'Bizen',
      subtitle: 'AI · business agent',
      tags: ['FastAPI', 'GraphDB'],
      metric: null,
      url: 'yvaltt.com/en/projects/bizen',
    });
  });

  it('projet inconnu : pas de carte', () => {
    expect(projectCard('fr', 'inconnu')).toBeNull();
  });

  it('article : thème, titre, auteur et date longue, adresse du blog', () => {
    expect(articleCard('fr', article)).toEqual({
      theme: 'Agents IA',
      title: 'T',
      byline: 'Yvan Tchoutouo · 5 décembre 2026',
      url: 'yvaltt.com/fr/blog',
    });
    expect(articleCard('en', article)).toMatchObject({ theme: 'AI agents', byline: 'Yvan Tchoutouo · December 5, 2026', url: 'yvaltt.com/en/blog' });
  });

  it('aucun emplacement de contenu manquant sur les cartes, dans les deux langues', () => {
    for (const locale of routing.locales) {
      const cards = [homeCard(locale), ...content.projects.map(({ slug }) => projectCard(locale, slug))];
      expect(cards).not.toContain(null);
      expect(texts(cards).filter((text) => PLACEHOLDER.test(text))).toEqual([]);
    }
  });
});
