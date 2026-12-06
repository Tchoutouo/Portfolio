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
