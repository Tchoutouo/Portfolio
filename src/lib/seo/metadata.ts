// Métadonnées d'une page : titre, description, adresse canonique, hreflang, Open Graph, Twitter.
// Les hreflang ne sont déclarés que dans le HTML (l'en-tête Link de next-intl est coupé) : un
// article peut n'exister que dans une langue, ce que l'en-tête ignore.
import type { Metadata } from 'next';
import { routing, type Locale } from '@/i18n/routing';
import { pageTitle } from '@/lib/title';
import { OG_SIZE } from './og';
import { absoluteUrl, localePath, neutralPath, ogImagePath, type SeoHref } from './urls';

const SITE_NAME = 'YVALTT';
const OG_LOCALE: Record<Locale, string> = { fr: 'fr_FR', en: 'en_US' };

export type PageSeo = {
  locale: Locale;
  href: SeoHref;
  /** Nom de la page : le titre est « YVALTT — <name> ». */
  name: string;
  /** null : aucune balise de description (contenu manquant). */
  description: string | null;
  /** Langues où la page existe ; toutes par défaut. */
  locales?: readonly Locale[];
  /** Article : date de publication, AAAA-MM-JJ. */
  published?: string;
};

export function pageMetadata({ locale, href, name, description, locales = routing.locales, published }: PageSeo): Metadata {
  const title = pageTitle(name);
  const url = absoluteUrl(localePath(locale, href));
  const image = absoluteUrl(ogImagePath(locale, href));
  const languages: Record<string, string> = Object.fromEntries(locales.map((code) => [code, absoluteUrl(localePath(code, href))]));
  // x-default (l'adresse sans langue, redirigée selon le navigateur) n'a de sens que si la page
  // existe dans toutes les langues.
  if (routing.locales.every((code) => locales.includes(code))) languages['x-default'] = absoluteUrl(neutralPath(href));
  const text = description ? { description } : {};
  const openGraph = {
    siteName: SITE_NAME,
    locale: OG_LOCALE[locale],
    alternateLocale: locales.filter((code) => code !== locale).map((code) => OG_LOCALE[code]),
    url,
    title,
    ...text,
    images: [{ url: image, ...OG_SIZE, alt: title, type: 'image/png' }],
  };
  return {
    title,
    ...text,
    alternates: { canonical: url, languages },
    openGraph: published
      ? { ...openGraph, type: 'article', publishedTime: published, authors: [absoluteUrl(localePath(locale, '/a-propos'))] }
      : { ...openGraph, type: 'website' },
    twitter: { card: 'summary_large_image', title, ...text, images: [image] },
  };
}
