// Adresses utilisées par le référencement : balises des pages, images de partage, sitemap.
import { getPathname } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { SITE_URL } from '@/lib/site';

/** Une page du site, désignée par son chemin interne (celui du français). */
export type SeoHref =
  | '/'
  | '/projets'
  | '/recherche'
  | '/blog'
  | '/a-propos'
  | { pathname: '/projets/[slug]'; params: { slug: string } }
  | { pathname: '/blog/[slug]'; params: { slug: string } };

export const projectHref = (slug: string): SeoHref => ({ pathname: '/projets/[slug]', params: { slug } });
export const articleHref = (slug: string): SeoHref => ({ pathname: '/blog/[slug]', params: { slug } });

/** Chemin de la page dans une langue : « /fr/projets », « /en/projects ». */
export function localePath(locale: Locale, href: SeoHref): string {
  return getPathname({ locale, href });
}

/**
 * Chemin sans préfixe de langue (« /projets », « / ») : le proxy le redirige vers la langue du
 * navigateur. C'est l'adresse x-default, comme dans l'en-tête Link de next-intl.
 */
export function neutralPath(href: SeoHref): string {
  const prefix = `/${routing.defaultLocale}`;
  const path = localePath(routing.defaultLocale, href);
  return path === prefix ? '/' : path.slice(prefix.length);
}

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path}`;
}

/**
 * Adresses d'une page dans les langues où elle existe, pour les hreflang. x-default (l'adresse
 * sans langue, redirigée selon le navigateur) n'a de sens que si la page existe dans toutes.
 */
export function languageAlternates(href: SeoHref, locales: readonly Locale[] = routing.locales): Record<string, string> {
  const languages: Record<string, string> = Object.fromEntries(locales.map((code) => [code, absoluteUrl(localePath(code, href))]));
  if (routing.locales.every((code) => locales.includes(code))) languages['x-default'] = absoluteUrl(neutralPath(href));
  return languages;
}

/**
 * Image de partage d'une page (routes de src/app/og/) : un projet ou un article a la sienne, les
 * autres pages reprennent celle de l'accueil.
 */
export function ogImagePath(locale: Locale, href: SeoHref): string {
  if (typeof href === 'string') return `/og/${locale}`;
  const slug = encodeURIComponent(href.params.slug);
  return href.pathname === '/projets/[slug]' ? `/og/${locale}/projets/${slug}` : `/og/${locale}/blog/${slug}`;
}

/** Adresse écrite sur une image : « yvaltt.com », « yvaltt.com/fr/projets/solvilo ». */
export function displayUrl(path: string): string {
  return new URL(SITE_URL).host + (path === '/' ? '' : path);
}
