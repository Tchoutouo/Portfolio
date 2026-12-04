import { expect, it } from 'vitest';
import { getPathname } from '@/i18n/navigation';

// Adresses d'IMPLEMENTATION.md §4 : [chemin interne, adresse FR, adresse EN].
const pages = [
  ['/', '/fr', '/en'],
  ['/projets', '/fr/projets', '/en/projects'],
  ['/recherche', '/fr/recherche', '/en/research'],
  ['/blog', '/fr/blog', '/en/blog'],
  ['/a-propos', '/fr/a-propos', '/en/about'],
] as const;

it.each(pages)('la page %s a son adresse française et son adresse anglaise', (href, fr, en) => {
  expect(getPathname({ locale: 'fr', href })).toBe(fr);
  expect(getPathname({ locale: 'en', href })).toBe(en);
});

it('une page de projet garde le même slug dans les deux langues', () => {
  const href = { pathname: '/projets/[slug]', params: { slug: 'kg-builder' } } as const;
  expect(getPathname({ locale: 'fr', href })).toBe('/fr/projets/kg-builder');
  expect(getPathname({ locale: 'en', href })).toBe('/en/projects/kg-builder');
});

it('un article garde le même slug dans les deux langues', () => {
  const href = { pathname: '/blog/[slug]', params: { slug: 'exemple-article' } } as const;
  expect(getPathname({ locale: 'fr', href })).toBe('/fr/blog/exemple-article');
  expect(getPathname({ locale: 'en', href })).toBe('/en/blog/exemple-article');
});
