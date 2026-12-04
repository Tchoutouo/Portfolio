import { expect, test } from '@playwright/test';

test.describe('langue', () => {
  test('un navigateur anglais arrive sur /en', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'en-US' });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page).toHaveURL(/\/en$/);
    await context.close();
  });

  test('sans préférence reconnue, la racine mène au français', async ({ request }) => {
    const variants: Record<string, string>[] = [{}, { 'accept-language': 'de-DE,de;q=0.9' }];
    for (const headers of variants) {
      const res = await request.get('/', { headers, maxRedirects: 0 });
      expect(res.status()).toBeGreaterThanOrEqual(300);
      expect(res.status()).toBeLessThan(400);
      expect(res.headers()['location']).toMatch(/\/fr$/);
    }
  });

  test('une page n’est jamais servie sous l’adresse de l’autre langue', async ({ request }) => {
    const res = await request.get('/en/projets', { maxRedirects: 0 });
    if (res.status() >= 300 && res.status() < 400) {
      expect(res.headers()['location']).toMatch(/\/en\/projects$/);
    } else {
      expect(res.status()).toBe(404);
    }
  });
});
