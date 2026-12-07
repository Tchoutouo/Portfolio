import { expect, test } from '@playwright/test';

/**
 * Mesure d'audience. Les tests tournent sans identifiant de site (playwright.config.ts) : aucun
 * script d'Umami n'est chargé, rien ne part vers stats.yvaltt.com.
 */
test.describe('mesure d’audience', () => {
  test('sans identifiant, aucun script Umami', async ({ page }) => {
    await page.goto('/fr');
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('script[data-website-id]')).toHaveCount(0);
  });
});
