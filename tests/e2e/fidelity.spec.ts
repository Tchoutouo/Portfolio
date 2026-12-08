import { expect, test, type Page } from '@playwright/test';

// Écarts relevés entre le site et les maquettes (docs/design/mockups), figés une fois corrigés :
// chaque valeur attendue est celle que le navigateur calcule sur la maquette.

/** Fond des surfaces « carte » (background: var(--card)), calculé sur Home.dc.html. */
const CARD = {
  dark: 'linear-gradient(rgb(21, 37, 44) 0%, rgb(14, 25, 30) 100%)',
  light: 'linear-gradient(rgb(255, 255, 255) 0%, rgb(240, 243, 238) 100%)',
} as const;

/**
 * Surfaces peintes par background: var(--card) dans les maquettes : cartes de projets et de
 * services, compétences, graphe (panneau, ou liste des domaines sur téléphone), contact,
 * formulaire, schéma d'architecture, pile technique d'un projet, « Sur cette page ».
 */
const SURFACES: { path: string; selectors: string[]; wide?: string[]; narrow?: string[] }[] = [
  { path: '/fr', selectors: ['.yv-pin', '.yv-cat', '.yv-ccard', '.yv-form'], wide: ['#relations aside'], narrow: ['#relations .yv-show-sm > div'] },
  { path: '/fr/projets/kg-builder', selectors: ['main figure'] },
  { path: '/fr/projets/kagoo-os', selectors: ['main dd li'] },
  { path: '/fr/a-propos', selectors: ['.yv-jump', '.yv-ccard', '.yv-form'] },
];

/** Fonds (background-image) des éléments affichés du sélecteur, sans doublon. */
async function backgrounds(page: Page, selector: string): Promise<string[]> {
  return page.locator(selector).evaluateAll((elements) => [
    ...new Set(elements.filter((element) => element.getClientRects().length > 0).map((element) => getComputedStyle(element).backgroundImage)),
  ]);
}

/** Bas d'une boîte, en pixels depuis le haut de la page. */
async function bottom(page: Page, selector: string): Promise<number> {
  const box = await page.locator(selector).boundingBox();
  return (box?.y ?? 0) + (box?.height ?? 0);
}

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

  for (const theme of ['dark', 'light'] as const) {
    test(`surfaces « carte » : le dégradé des maquettes, thème ${theme === 'dark' ? 'sombre' : 'clair'} (Home, Mobile, CaseStudy, Contact)`, async ({ page, isMobile }) => {
      await page.addInitScript((value) => localStorage.setItem('yv-theme', value), theme);
      for (const { path, selectors, wide = [], narrow = [] } of SURFACES) {
        await page.goto(path);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        for (const selector of [...selectors, ...(isMobile ? narrow : wide)]) {
          expect.soft(await backgrounds(page, selector), `${path} ${selector}`).toEqual([CARD[theme]]);
        }
      }
    });
  }

  test('carte de contact sur téléphone : 22 px sous les moyens de contact, plus la bordure (Mobile)', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'petit écran');
    for (const path of ['/fr', '/fr/a-propos']) {
      await page.goto(path);
      // Mobile.dc.html : 23 px entre le bas de la liste et le bas de la carte, à 2 px près.
      const gap = (await bottom(page, '.yv-ccard')) - (await bottom(page, '.yv-ccard .yv-cgrid'));
      expect.soft(Math.abs(gap - 23), `${path} : ${gap.toFixed(1)} px`).toBeLessThanOrEqual(2);
    }
  });
});
