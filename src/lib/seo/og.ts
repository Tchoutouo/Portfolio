// Textes des images de partage (ShareImages.dc.html) : accueil, projet, article.
// Vues de production seulement : aucun emplacement « [à préciser] » ne sort sur une image.
import { createTranslator } from 'next-intl';
import { content } from '@content/index';
import type { Locale } from '@/i18n/routing';
import { formatArticleDate, type ArticleMeta } from '@/lib/blog';
import { getProfile, getProjectPage } from '@/lib/content/resolve';
import en from '../../../messages/en.json';
import fr from '../../../messages/fr.json';
import { displayUrl, localePath, projectHref } from './urls';

const MESSAGES = { fr, en } as const;

/** Format Open Graph : 1200 × 630, le rapport attendu par LinkedIn, WhatsApp et X. */
export const OG_SIZE = { width: 1200, height: 630 } as const;

/** Nombre maximal de technologies affichées sur la carte d'un projet, comme sur la maquette. */
const MAX_TAGS = 4;

export type HomeCardData = {
  name: string;
  role: string;
  tagline: string;
  stats: { value: string; label: string }[];
  /** Adresse écrite en bas de l'image. */
  site: string;
};

export type ProjectCardData = {
  kicker: string;
  title: string;
  subtitle: string | null;
  tags: string[];
  /** Chiffre clé d'une étude de cas complète ; aucun pour une page légère. */
  metric: { value: string; label: string | null } | null;
  url: string;
};

export type ArticleCardData = { theme: string; title: string; byline: string; url: string };

function translator(locale: Locale) {
  return createTranslator({ locale, messages: MESSAGES[locale] });
}

export function homeCard(locale: Locale): HomeCardData {
  const t = translator(locale);
  return {
    name: getProfile(locale, false).shortName,
    role: t('seo.role'),
    tagline: t('home.heroWords'),
    stats: content.stats.map(({ key, value, plus }) => ({
      value: `${plus ? '+' : ''}${value}`,
      label: t(`seo.${key}`, { count: value }),
    })),
    site: displayUrl('/'),
  };
}

export function projectCard(locale: Locale, slug: string): ProjectCardData | null {
  const page = getProjectPage(locale, slug, false);
  if (!page) return null;
  const t = translator(locale);
  const { project } = page;
  const metric = page.kind === 'full' && page.study.metric ? { value: page.study.metric, label: page.study.metricLabel } : null;
  return {
    kicker: page.kind === 'full' ? t('projects.links.caseStudy') : t('home.types.project'),
    title: project.title,
    subtitle: project.kind,
    tags: project.stack.slice(0, MAX_TAGS).map((item) => item.label),
    metric,
    url: displayUrl(localePath(locale, projectHref(slug))),
  };
}

export function articleCard(locale: Locale, meta: ArticleMeta): ArticleCardData {
  const t = translator(locale);
  return {
    theme: t(`blog.categories.${meta.theme}`),
    title: meta.title,
    byline: `${getProfile(locale, false).shortName} · ${formatArticleDate(locale, meta.date)}`,
    url: displayUrl(localePath(locale, '/blog')),
  };
}
