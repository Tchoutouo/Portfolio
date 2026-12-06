import { expect, test } from '@playwright/test';

// Référencement et partage : images de partage, métadonnées, données structurées, sitemap,
// robots.txt et icônes. Les requêtes ne dépendent pas de l'écran : une seule fois, sur grand écran.
test.skip(({ isMobile }) => isMobile, 'requêtes sans rendu : une seule fois');

/** Largeur et hauteur d'un PNG, lues dans son en-tête IHDR. */
function pngSize(body: Buffer) {
  return { width: body.readUInt32BE(16), height: body.readUInt32BE(20) };
}

test.describe('images de partage', () => {
  for (const path of ['/og/fr', '/og/en', '/og/fr/projets/solvilo', '/og/en/projets/bizen']) {
    test(`${path} : PNG 1200 × 630 de moins de 1 Mo, sans cookie ni redirection`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toBe('image/png');
      expect(response.headers()['set-cookie']).toBeUndefined();
      const body = await response.body();
      expect(body.length).toBeLessThan(1_000_000);
      expect(body.subarray(1, 4).toString('latin1')).toBe('PNG');
      expect(pngSize(body)).toEqual({ width: 1200, height: 630 });
    });
  }

  test('projet inconnu ou langue inconnue : 404', async ({ request }) => {
    expect((await request.get('/og/fr/projets/inconnu', { maxRedirects: 0 })).status()).toBe(404);
    expect((await request.get('/og/de', { maxRedirects: 0 })).status()).toBe(404);
  });
});

const SITE = 'https://yvaltt.com';
/** Emplacement d'un contenu manquant (« [à préciser] ») : jamais dans une balise en production. */
const PLACEHOLDER = /\[[^\]\n]{1,80}\]/;

/** Pages contrôlées : leurs adresses dans chaque langue, sans langue (x-default), et leur image. */
const META_PAGES = [
  { path: '/fr', fr: '/fr', en: '/en', xDefault: '/', image: '/og/fr' },
  { path: '/en/projects', fr: '/fr/projets', en: '/en/projects', xDefault: '/projets', image: '/og/en' },
  { path: '/fr/projets/solvilo', fr: '/fr/projets/solvilo', en: '/en/projects/solvilo', xDefault: '/projets/solvilo', image: '/og/fr/projets/solvilo' },
  { path: '/en/projects/bizen', fr: '/fr/projets/bizen', en: '/en/projects/bizen', xDefault: '/projets/bizen', image: '/og/en/projets/bizen' },
  { path: '/fr/recherche', fr: '/fr/recherche', en: '/en/research', xDefault: '/recherche', image: '/og/fr' },
  { path: '/en/about', fr: '/fr/a-propos', en: '/en/about', xDefault: '/a-propos', image: '/og/en' },
  { path: '/fr/blog', fr: '/fr/blog', en: '/en/blog', xDefault: '/blog', image: '/og/fr' },
];

test.describe('métadonnées', () => {
  for (const meta of META_PAGES) {
    test(`${meta.path} : canonique, hreflang, description, Open Graph et Twitter dans le <head>`, async ({ page, request }) => {
      await page.goto(meta.path);
      const head = page.locator('head');
      await expect(head.locator('link[rel="canonical"]')).toHaveAttribute('href', SITE + meta.path);
      for (const [lang, path] of [['fr', meta.fr], ['en', meta.en], ['x-default', meta.xDefault]]) {
        await expect(head.locator(`link[rel="alternate"][hreflang="${lang}"]`)).toHaveAttribute('href', SITE + path);
      }
      const description = (await head.locator('meta[name="description"]').getAttribute('content')) ?? '';
      expect(description.length).toBeGreaterThan(20);
      expect(description).not.toMatch(PLACEHOLDER);
      await expect(head.locator('meta[property="og:url"]')).toHaveAttribute('content', SITE + meta.path);
      await expect(head.locator('meta[property="og:image"]')).toHaveAttribute('content', SITE + meta.image);
      await expect(head.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
      const image = await request.get(meta.image);
      expect(image.status()).toBe(200);
      expect(image.headers()['content-type']).toBe('image/png');
    });
  }

  test('pas d’en-tête Link hreflang : les langues ne sont déclarées que dans le HTML', async ({ request }) => {
    const response = await request.get('/fr/projets', { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(response.headers()['link'] ?? '').not.toContain('hreflang');
  });
});
