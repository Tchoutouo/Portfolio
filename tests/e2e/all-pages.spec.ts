import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { overflowing, sitemapPaths } from './support/site';

// Toutes les pages du plan du site (42 aujourd'hui), et non plus un échantillon : sur téléphone
// à 390 puis 320 px (zoom à 400 % d'un écran de 1280 px, WCAG 1.4.10), et sous axe.

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
/** Emplacement d'un contenu manquant (« [à préciser] ») : aucun ne doit rester visible en production. */
const PLACEHOLDER = /\[[^\]\n]{1,80}\]/;

/**
 * Défile jusqu'en bas, un écran à la fois : chaque apparition se déclenche, puis s'achève. Les
 * boucles décoratives sans fin reviennent ensuite à leur première image : l'orbite autour de la
 * photo est un carré qui tourne, dont la boîte déborde en tournant sans que le cercle dessiné sorte.
 */
async function scrollToEnd(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
  });
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      if (animation.effect?.getTiming().iterations !== Infinity) continue;
      animation.pause();
      animation.currentTime = 0;
    }
  });
}

test.describe('toutes les pages du plan du site', () => {
  for (const { width, height } of [
    { width: 390, height: 844 },
    { width: 320, height: 640 },
  ]) {
    test(`${width} px : titre, aucun emplacement, aucun débordement`, async ({ page, request, isMobile }) => {
      test.skip(!isMobile, 'petits écrans');
      test.setTimeout(8 * 60_000);
      await page.setViewportSize({ width, height });
      for (const path of await sitemapPaths(request)) {
        await test.step(path, async () => {
          await page.goto(path);
          await scrollToEnd(page);
          expect.soft(await overflowing(page, width), path).toEqual([]);
          expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
          expect.soft(await page.title(), path).toMatch(/^YVALTT — /);
          expect.soft((await page.locator('body').innerText()).match(PLACEHOLDER)?.[0] ?? null, path).toBeNull();
        });
      }
    });
  }

  test('axe WCAG 2.2 AA : thème sombre sur grand écran, clair sur téléphone', async ({ page, request, isMobile }) => {
    test.setTimeout(8 * 60_000);
    const theme = isMobile ? 'light' : 'dark';
    await page.addInitScript((value) => localStorage.setItem('yv-theme', value), theme);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const path of await sitemapPaths(request)) {
      await test.step(path, async () => {
        await page.goto(path);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        const { violations } = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
        const found = violations.map((v) => `${v.id} (${v.nodes.length}) : ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
        expect.soft(found, path).toEqual([]);
      });
    }
  });
});
