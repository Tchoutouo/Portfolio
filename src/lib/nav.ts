import type { ComponentProps } from 'react';
import type { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

/** Adresse acceptée par le `Link` de next-intl (chemin interne, paramètres, ancre). */
export type Href = ComponentProps<typeof Link>['href'];

/** La page courante, pour l'entrée active du menu et la cible du contact. */
export type PageId = 'home' | 'projects' | 'project' | 'research' | 'blog' | 'article' | 'about' | 'other';

export type NavKey = 'projects' | 'skills' | 'services' | 'research' | 'blog' | 'about' | 'contact';

export type NavItem = { key: NavKey; href: Href; current: boolean };

const CURRENT: Partial<Record<PageId, NavKey>> = {
  projects: 'projects',
  project: 'projects',
  research: 'research',
  blog: 'blog',
  article: 'blog',
  about: 'about',
};

/** Le contact : le bloc « Travailler ensemble » sur l'accueil, le formulaire d'À propos ailleurs. */
export function getContactHref(page: PageId): Href {
  return page === 'home' ? { pathname: '/', hash: 'travailler' } : { pathname: '/a-propos', hash: 'contact' };
}

/** Les sept entrées du menu, dans l'ordre des maquettes (Home.dc.html : navItems). */
export function getNavItems(page: PageId): NavItem[] {
  const items: [NavKey, Href][] = [
    ['projects', '/projets'],
    ['skills', { pathname: '/', hash: 'competences' }],
    ['services', { pathname: '/', hash: 'services' }],
    ['research', '/recherche'],
    ['blog', '/blog'],
    ['about', '/a-propos'],
    ['contact', getContactHref(page)],
  ];
  return items.map(([key, href]) => ({ key, href, current: CURRENT[page] === key }));
}

/** Segment dynamique d'un modèle de route : « [slug] ». */
const DYNAMIC = /^\[([^\]]+)\]$/;

/** Le modèle interne (clé de `routing.pathnames`) dont relève un chemin interne, s'il y en a un. */
function templateOf(pathname: string): string | null {
  if (pathname in routing.pathnames) return pathname;
  const parts = pathname.split('/');
  for (const template of Object.keys(routing.pathnames)) {
    const segments = template.split('/');
    if (segments.length === parts.length && segments.every((segment, i) => DYNAMIC.test(segment) || segment === parts[i])) {
      return template;
    }
  }
  return null;
}

/**
 * Cible des liens de langue : la page courante, dans l'autre langue.
 * - `pathname` est le chemin interne que donne le `usePathname` de next-intl. Pour une page à
 *   slug précalculée (/en/projects/goo-ai est construite sous /en/projets/goo-ai), c'est le
 *   chemin rempli, que next-intl ne sait pas traduire : on retrouve son modèle.
 * - Sur la 404 d'un slug inconnu, Next ne fournit pas le paramètre (ou laisse « [slug] ») :
 *   les liens mènent alors à l'accueil de chaque langue.
 * - Une adresse hors des routes (404) garde son chemin.
 */
export function languageHref(pathname: string, params: Readonly<Record<string, string | string[] | undefined>>): Href {
  const template = templateOf(pathname);
  if (template === null) return { pathname } as unknown as Href;
  const names = template.split('/').flatMap((segment) => DYNAMIC.exec(segment)?.[1] ?? []);
  if (names.length === 0) return { pathname: template } as Href;
  const values = Object.fromEntries(names.map((name) => [name, params[name]]));
  const resolved = Object.values(values).every((value) => typeof value === 'string' && value !== '' && !DYNAMIC.test(value));
  return resolved ? ({ pathname: template, params: values } as unknown as Href) : { pathname: '/' };
}

