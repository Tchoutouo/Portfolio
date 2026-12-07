import { expect, test } from '@playwright/test';

// Écarts relevés entre le site et les maquettes (docs/design/mockups), figés une fois corrigés :
// chaque valeur attendue est celle que le navigateur calcule sur la maquette.

test.describe('fidélité aux maquettes', () => {
  test('sélecteur de langue : pastilles de 42 px sur grand écran, de 34 px sur téléphone (Home, Mobile)', async ({ page, isMobile }) => {
    await page.goto('/fr');
    const pills = page.locator('.yv-hdr [role="group"] a');
    await expect(pills).toHaveCount(2);
    for (const pill of await pills.all()) {
      expect((await pill.boundingBox())?.width).toBeCloseTo(isMobile ? 34 : 42, 0);
    }
  });

  test('en-tête à 390 px : le bouton Menu s’arrête à 16 px du bord (Mobile)', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'petit écran');
    await page.goto('/fr');
    const box = await page.locator('.yv-menu-btn').boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeCloseTo(374, 0);
  });
});
