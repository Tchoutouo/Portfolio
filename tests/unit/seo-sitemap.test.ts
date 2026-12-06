import { describe, expect, it } from 'vitest';
import { sitemapEntries } from '@/lib/seo/sitemap';

describe('sitemap', () => {
  const entries = sitemapEntries({ projects: ['solvilo'], articles: { fr: [], en: [] } });

  it('une entrée par page et par langue : 5 rubriques et 1 projet, × 2 langues', () => {
    expect(entries).toHaveLength(12);
    expect(entries.map((entry) => entry.url)).toEqual(
      expect.arrayContaining(['https://yvaltt.com/fr', 'https://yvaltt.com/en', 'https://yvaltt.com/fr/a-propos', 'https://yvaltt.com/en/about']),
    );
  });

  it('une page présente dans les deux langues déclare fr, en et x-default, sans date', () => {
    const solvilo = entries.find((entry) => entry.url === 'https://yvaltt.com/en/projects/solvilo');
    expect(solvilo?.alternates?.languages).toEqual({
      fr: 'https://yvaltt.com/fr/projets/solvilo',
      en: 'https://yvaltt.com/en/projects/solvilo',
      'x-default': 'https://yvaltt.com/projets/solvilo',
    });
    expect(solvilo).not.toHaveProperty('lastModified');
  });

  it('article en français seulement : une seule entrée, datée, sans autre langue', () => {
    const withArticle = sitemapEntries({ projects: [], articles: { fr: [{ slug: 'a', date: '2026-12-05' }], en: [] } });
    expect(withArticle.filter((entry) => entry.url.includes('/blog/'))).toEqual([
      { url: 'https://yvaltt.com/fr/blog/a', lastModified: '2026-12-05', alternates: { languages: { fr: 'https://yvaltt.com/fr/blog/a' } } },
    ]);
  });

  it('aucune adresse en double, même pour un article traduit', () => {
    const all = sitemapEntries({
      projects: ['solvilo', 'bizen'],
      articles: { fr: [{ slug: 'a', date: '2026-12-05' }], en: [{ slug: 'a', date: '2026-12-06' }] },
    });
    const urls = all.map((entry) => entry.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(all.find((entry) => entry.url === 'https://yvaltt.com/en/blog/a')).toMatchObject({
      lastModified: '2026-12-06',
      alternates: { languages: { 'x-default': 'https://yvaltt.com/blog/a' } },
    });
  });
});
