// Données structurées (schema.org, JSON-LD) : Person, ScholarlyArticle, BlogPosting,
// BreadcrumbList. Vues de production seulement : un contenu manquant n'apparaît pas.
import type { Locale } from '@/i18n/routing';
import type { ArticleMeta } from '@/lib/blog';
import type { ProfileView, PublicationView } from '@/lib/content/resolve';
import { SITE_URL } from '@/lib/site';
import { absoluteUrl, articleHref, localePath, ogImagePath, type SeoHref } from './urls';

export type JsonLdObject = Record<string, unknown>;

const CONTEXT = 'https://schema.org';
/** Premier maillon de chaque fil d'Ariane : le nom du site, vers l'accueil de la langue. */
const SITE_NAME = 'YVALTT';
const HOME = `${SITE_URL}/`;

/** Identifiant de la personne, commun à toutes les pages. */
export const PERSON_ID = `${SITE_URL}/#person`;

/**
 * Le bloc à placer dans <script type="application/ld+json">. « < » devient < : un texte
 * ne peut pas fermer la balise (méthode de la doc Next, guides/json-ld).
 */
export function jsonLdString(data: object): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** Auteur d'un article ou d'une publication : une référence à la personne. */
function personRef(profile: ProfileView): JsonLdObject {
  return { '@type': 'Person', '@id': PERSON_ID, name: profile.shortName, url: HOME };
}

export function personJsonLd({ profile, role, image }: { profile: ProfileView; role: string; image: string }): JsonLdObject {
  // Profils publics connus ; Google Scholar n'y entre qu'une fois son adresse renseignée.
  const sameAs = [profile.linkedin.href, profile.github.href, profile.scholar].filter(
    (url): url is string => typeof url === 'string' && url.startsWith('https://'),
  );
  return {
    '@context': CONTEXT,
    '@type': 'Person',
    '@id': PERSON_ID,
    name: profile.name,
    alternateName: profile.shortName,
    jobTitle: role,
    url: HOME,
    image,
    sameAs,
  };
}

export function breadcrumbJsonLd(locale: Locale, trail: { name: string; href: SeoHref }[]): JsonLdObject {
  const items: { name: string; href: SeoHref }[] = [{ name: SITE_NAME, href: '/' }, ...trail];
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(localePath(locale, item.href)),
    })),
  };
}

/**
 * Publications titrées. Une date n'est donnée qu'une fois l'article publié (un article accepté
 * paraîtra plus tard). Les coauteurs restent à préciser : seul Yvan est déclaré.
 */
export function scholarlyArticlesJsonLd(publications: PublicationView[], profile: ProfileView): JsonLdObject[] {
  return publications.flatMap((paper) =>
    paper.title
      ? [
          {
            '@context': CONTEXT,
            '@type': 'ScholarlyArticle',
            headline: paper.title,
            author: personRef(profile),
            keywords: paper.tags.join(', '),
            ...(paper.status === 'published' ? { datePublished: paper.year } : {}),
          },
        ]
      : [],
  );
}

export function blogPostingJsonLd({ meta, locale, profile }: { meta: ArticleMeta; locale: Locale; profile: ProfileView }): JsonLdObject {
  const href = articleHref(meta.slug);
  const url = absoluteUrl(localePath(locale, href));
  return {
    '@context': CONTEXT,
    '@type': 'BlogPosting',
    headline: meta.title,
    description: meta.excerpt,
    datePublished: meta.date,
    inLanguage: locale,
    url,
    mainEntityOfPage: url,
    image: absoluteUrl(ogImagePath(locale, href)),
    author: personRef(profile),
  };
}
