import { expect, test, type Page } from '@playwright/test';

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

/** Les blocs de données structurées d'une page, relus. */
async function jsonLd(page: Page) {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  return blocks.map((block) => JSON.parse(block) as Record<string, unknown>);
}

const ofType = (blocks: Record<string, unknown>[], type: string) => blocks.filter((block) => block['@type'] === type);

test.describe('données structurées', () => {
  test('/fr : une Person, avec LinkedIn, GitHub et une photo qui répond', async ({ page, request }) => {
    await page.goto('/fr');
    const people = ofType(await jsonLd(page), 'Person');
    expect(people).toHaveLength(1);
    expect(people[0]?.sameAs).toEqual(
      expect.arrayContaining(['https://www.linkedin.com/in/valdes-tchoutouo-337b861b0/', 'https://github.com/Tchoutouo']),
    );
    const image = new URL(String(people[0]?.image));
    expect(image.origin).toBe(SITE);
    expect((await request.get(image.pathname)).status()).toBe(200);
  });

  test('/en/projects/goo-ai : fil d’Ariane YVALTT › Projects › GOO AI', async ({ page }) => {
    await page.goto('/en/projects/goo-ai');
    const [crumbs] = ofType(await jsonLd(page), 'BreadcrumbList');
    const items = crumbs?.itemListElement as { name: string; item: string }[];
    expect(items.map((item) => item.name)).toEqual(['YVALTT', 'Projects', 'GOO AI']);
    expect(items.at(-1)?.item).toBe(`${SITE}/en/projects/goo-ai`);
  });

  test('/fr/recherche : les deux publications titrées', async ({ page }) => {
    await page.goto('/fr/recherche');
    expect(ofType(await jsonLd(page), 'ScholarlyArticle')).toHaveLength(2);
  });

  test('/en/about : une Person et un fil d’Ariane', async ({ page }) => {
    await page.goto('/en/about');
    const blocks = await jsonLd(page);
    expect(ofType(blocks, 'Person')).toHaveLength(1);
    expect(ofType(blocks, 'BreadcrumbList')).toHaveLength(1);
  });

  for (const meta of META_PAGES) {
    test(`${meta.path} : des blocs lisibles, sans emplacement de contenu manquant`, async ({ page }) => {
      await page.goto(meta.path);
      const raw = await page.locator('script[type="application/ld+json"]').allTextContents();
      expect(raw.length).toBeGreaterThan(0);
      for (const block of raw) {
        const texts: string[] = [];
        JSON.parse(block, (_key, value: unknown) => (typeof value === 'string' && texts.push(value), value));
        expect(texts.filter((text) => PLACEHOLDER.test(text))).toEqual([]);
      }
    });
  }
});

test.describe('sitemap et robots', () => {
  test('/sitemap.xml : les 21 pages dans les deux langues, avec leurs équivalents', async ({ request }) => {
    const response = await request.get('/sitemap.xml', { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    const xml = await response.text();
    // 5 rubriques et 16 projets, × 2 langues ; aucun article publié pour l'instant.
    expect(xml.match(/<url>/g)).toHaveLength(42);
    expect(xml).toContain('<loc>https://yvaltt.com/en/projects/solvilo</loc>');
    expect(xml).toContain('hreflang="x-default"');
  });

  test('/robots.txt : tout est permis sauf /api/, avec l’adresse du sitemap', async ({ request }) => {
    const response = await request.get('/robots.txt', { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    const text = await response.text();
    expect(text).toContain('Allow: /');
    expect(text).toContain('Disallow: /api/');
    expect(text).toContain('Sitemap: https://yvaltt.com/sitemap.xml');
    // Les images de partage doivent rester lisibles par LinkedIn, WhatsApp et X.
    expect(text).not.toContain('/og');
  });
});

test.describe('icônes', () => {
  test('/favicon.ico : un fichier ICO de trois images', async ({ request }) => {
    const response = await request.get('/favicon.ico', { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    const body = await response.body();
    expect([...body.subarray(0, 4)]).toEqual([0, 0, 1, 0]);
    expect(body.readUInt16LE(4)).toBe(3);
  });

  test('/fr déclare l’icône Apple : un PNG de 180 × 180', async ({ page, request }) => {
    await page.goto('/fr');
    const href = (await page.locator('head link[rel="apple-touch-icon"]').getAttribute('href')) ?? '';
    expect(href).not.toBe('');
    const response = await request.get(href);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/png');
    expect(pngSize(await response.body())).toEqual({ width: 180, height: 180 });
  });
});
