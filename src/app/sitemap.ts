import type { MetadataRoute } from 'next';
import { content } from '@content/index';
import type { Locale } from '@/i18n/routing';
import { listArticles } from '@/lib/blog';
import { sitemapEntries, type SitemapInput } from '@/lib/seo/sitemap';

const published = (locale: Locale) => listArticles(locale, { includeDrafts: false });

/** /sitemap.xml, calculé au build : les rubriques, les projets et les articles publiés. */
export default function sitemap(): MetadataRoute.Sitemap {
  // Le type exige chaque langue : en ajouter une au site fait échouer la compilation ici.
  const articles: SitemapInput['articles'] = { fr: published('fr'), en: published('en') };
  return sitemapEntries({ projects: content.projects.map(({ slug }) => slug), articles });
}
