import { describe, expect, it } from 'vitest';
import { getPathname } from '@/i18n/navigation';
import { getContactHref, getNavItems, languageHref, type Href, type PageId } from '@/lib/nav';

/**
 * Adresse que rend le Link de next-intl : chemin localisé (getPathname) puis ancre, que
 * Link transmet à next/link avec le reste de l'objet (getPathname seul l'ignore).
 */
function urlOf(locale: 'fr' | 'en', href: Href) {
  const hash = typeof href === 'object' && href.hash ? `#${href.hash}` : '';
  // Le type d'adresse de Link (UrlObject) est plus large que celui de getPathname.
  return getPathname({ locale, href: href as Parameters<typeof getPathname>[0]['href'] }) + hash;
}

function hrefOf(page: PageId, key: string, locale: 'fr' | 'en' = 'fr') {
  const item = getNavItems(page).find((i) => i.key === key);
  if (!item) throw new Error(`entrée absente : ${key}`);
  return urlOf(locale, item.href);
}

const current = (page: PageId) => getNavItems(page).filter((i) => i.current).map((i) => i.key);

describe('menu principal', () => {
  it('a sept entrées, dans l’ordre de la maquette', () => {
    expect(getNavItems('home').map((i) => i.key)).toEqual(['projects', 'skills', 'services', 'research', 'blog', 'about', 'contact']);
  });

  it('sur l’accueil, mène aux sections de la page et au bloc « Travailler ensemble »', () => {
    expect(hrefOf('home', 'skills')).toBe('/fr#competences');
    expect(hrefOf('home', 'services')).toBe('/fr#services');
    expect(hrefOf('home', 'contact')).toBe('/fr#travailler');
    expect(current('home')).toEqual([]);
  });

  it('sur À propos, mène au formulaire de la page et marque À propos', () => {
    expect(hrefOf('about', 'contact')).toBe('/fr/a-propos#contact');
    expect(hrefOf('about', 'contact', 'en')).toBe('/en/about#contact');
    expect(current('about')).toEqual(['about']);
  });

  it('sur un projet, renvoie le contact vers À propos et marque Projets', () => {
    expect(hrefOf('project', 'contact')).toBe('/fr/a-propos#contact');
    expect(hrefOf('project', 'skills', 'en')).toBe('/en#competences');
    expect(current('project')).toEqual(['projects']);
  });

  it('sur un article, marque Blog', () => {
    expect(current('article')).toEqual(['blog']);
    expect(current('other')).toEqual([]);
  });

  it('donne au bouton « Me contacter » la même cible que l’entrée Contact', () => {
    expect(urlOf('fr', getContactHref('home'))).toBe('/fr#travailler');
    expect(urlOf('en', getContactHref('blog'))).toBe('/en/about#contact');
  });
});

describe('languageHref', () => {
  it('garde le modèle interne d’une route et ses paramètres', () => {
    const href = languageHref('/projets/[slug]', { slug: 'goo-ai' });
    expect(href).toEqual({ pathname: '/projets/[slug]', params: { slug: 'goo-ai' } });
    expect(urlOf('en', href)).toBe('/en/projects/goo-ai');
  });

  it('retrouve le modèle depuis le chemin interne d’une page précalculée', () => {
    // /en/projects/goo-ai est précalculée sous /en/projets/goo-ai : next-intl rend ce chemin tel quel.
    const href = languageHref('/projets/goo-ai', { slug: 'goo-ai' });
    expect(urlOf('en', href)).toBe('/en/projects/goo-ai');
    expect(urlOf('fr', href)).toBe('/fr/projets/goo-ai');
  });

  it('une page sans paramètre garde son chemin', () => {
    expect(urlOf('en', languageHref('/a-propos', {}))).toBe('/en/about');
  });

  it('404 d’un slug inconnu (paramètre absent ou non résolu) : l’accueil de chaque langue', () => {
    expect(languageHref('/projets/[slug]', {})).toEqual({ pathname: '/' });
    expect(languageHref('/blog/[slug]', { slug: '[slug]' })).toEqual({ pathname: '/' });
  });

  it('adresse inconnue : le même chemin dans l’autre langue', () => {
    expect(urlOf('en', languageHref('/nimporte', { rest: ['nimporte'] }))).toBe('/en/nimporte');
  });
});
