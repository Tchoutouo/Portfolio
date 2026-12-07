import type { APIRequestContext, Page } from '@playwright/test';

/** Pages du site contrôlées une à une par les tests de bout en bout, dans les deux langues. */
export const PAGES = [
  '/fr',
  '/en',
  '/fr/projets',
  '/en/projects',
  '/fr/projets/kg-builder',
  '/en/projects/goo-ai',
  '/fr/projets/bizen',
  '/fr/a-propos',
  '/en/about',
  '/fr/recherche',
  '/en/research',
  '/fr/blog',
  '/en/blog',
];

/** Chemins de toutes les pages du plan du site (/sitemap.xml), rapportés au serveur de test. */
export async function sitemapPaths(request: APIRequestContext): Promise<string[]> {
  const xml = await (await request.get('/sitemap.xml')).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => new URL(loc).pathname);
}

/**
 * Éléments qui dépassent la largeur de l'écran (5 au plus). La racine coupe tout débordement
 * (overflow-x: clip) : on cherche donc les éléments qui dépassent hors d'un conteneur qui les fait
 * défiler ou les rogne lui-même.
 */
export async function overflowing(page: Page, width: number): Promise<string[]> {
  return page.evaluate((limit) => {
    const contained = (el: Element) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        if (getComputedStyle(p).overflowX !== 'visible') return true;
      }
      return false;
    };
    return [...document.querySelectorAll('body *')]
      .filter((el) => el.getBoundingClientRect().right > limit + 1 && !contained(el))
      .map((el) => `${el.tagName.toLowerCase()}.${el.getAttribute('class') ?? ''}`)
      .slice(0, 5);
  }, width);
}
