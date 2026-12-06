// Entrées du sitemap : une par page et par langue où elle existe, chacune avec ses équivalents
// dans les autres langues. Seuls les articles portent une date : le reste du site n'en a pas
// de fiable (une date de build ferait croire à une mise à jour à chaque déploiement).
import type { MetadataRoute } from 'next';
import { routing, type Locale } from '@/i18n/routing';
import { absoluteUrl, articleHref, languageAlternates, localePath, projectHref, type SeoHref } from './urls';

export type SitemapInput = {
  projects: readonly string[];
  articles: Record<Locale, readonly { slug: string; date: string }[]>;
};

/** Rubriques du site, présentes dans toutes les langues. */
const SECTIONS: readonly SeoHref[] = ['/', '/projets', '/recherche', '/blog', '/a-propos'];

type SitemapPage = { href: SeoHref; locales: readonly Locale[]; dates?: Partial<Record<Locale, string>> };

/** Un article par slug, avec les langues où il est publié et sa date dans chacune. */
function articlePages(articles: SitemapInput['articles']): SitemapPage[] {
  const bySlug = new Map<string, Partial<Record<Locale, string>>>();
  for (const locale of routing.locales) {
    for (const { slug, date } of articles[locale]) bySlug.set(slug, { ...bySlug.get(slug), [locale]: date });
  }
  return [...bySlug].map(([slug, dates]) => ({
    href: articleHref(slug),
    locales: routing.locales.filter((locale) => dates[locale] !== undefined),
    dates,
  }));
}

export function sitemapEntries({ projects, articles }: SitemapInput): MetadataRoute.Sitemap {
  const pages: SitemapPage[] = [
    ...SECTIONS.map((href) => ({ href, locales: routing.locales })),
    ...projects.map((slug) => ({ href: projectHref(slug), locales: routing.locales })),
    ...articlePages(articles),
  ];
  return pages.flatMap(({ href, locales, dates }) => {
    const languages = languageAlternates(href, locales);
    return locales.map((locale) => {
      const lastModified = dates?.[locale];
      return { url: absoluteUrl(localePath(locale, href)), ...(lastModified ? { lastModified } : {}), alternates: { languages } };
    });
  });
}
