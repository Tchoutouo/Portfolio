import type { ComponentProps } from 'react';
import type { Link } from '@/i18n/navigation';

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
