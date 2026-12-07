import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { PAGES } from './support/site';

/**
 * Ce qu'entend un lecteur d'écran : listes annoncées comme telles (Safari et VoiceOver ignorent
 * une liste sans puces sans rôle explicite), liens vers un nouvel onglet signalés, lien d'évitement,
 * règles de bonnes pratiques d'axe en plus des critères WCAG (pages.spec.ts).
 */

const SKIP = { fr: 'Aller au contenu', en: 'Skip to content' } as const;
const NEW_TAB = { fr: 'nouvel onglet', en: 'new tab' } as const;
const localeOf = (path: string) => (path.startsWith('/en') ? 'en' : 'fr');

async function open(page: Page, path: string) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(path);
  await expect(page.locator('main')).toBeVisible();
}

test.describe('sémantique pour les lecteurs d’écran', () => {
  for (const path of PAGES) {
    test(`${path} : listes sans puces annoncées comme listes`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'même HTML sur les deux tailles d’écran');
      await open(page, path);
      const offenders = await page.evaluate(() =>
        [...document.querySelectorAll('ul, ol')]
          .filter((list) => getComputedStyle(list).listStyleType === 'none' && list.getAttribute('role') !== 'list')
          .map((list) => `${list.tagName.toLowerCase()}.${[...list.classList].slice(0, 4).join('.')}`),
      );
      expect(offenders).toEqual([]);
    });

    test(`${path} : liens vers un nouvel onglet signalés`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'même HTML sur les deux tailles d’écran');
      await open(page, path);
      const mention = NEW_TAB[localeOf(path)];
      const silent = await page.evaluate(
        (text) =>
          [...document.querySelectorAll('a[target="_blank"]')]
            .filter((link) => !`${link.textContent ?? ''} ${link.getAttribute('aria-label') ?? ''}`.includes(text))
            .map((link) => link.getAttribute('href') ?? '?'),
        mention,
      );
      expect(silent).toEqual([]);
    });

    test(`${path} : lien d’évitement, premier arrêt du clavier, mène au contenu`, async ({ page }) => {
      await open(page, path);
      const skip = page.getByRole('link', { name: SKIP[localeOf(path)], exact: true });
      // Masqué tant qu'il n'a pas le focus.
      expect((await skip.boundingBox())?.width ?? 0).toBeLessThanOrEqual(1);

      await page.keyboard.press('Tab');
      await expect(skip).toBeFocused();
      const box = await skip.boundingBox();
      const viewport = page.viewportSize();
      expect(box && viewport).toBeTruthy();
      if (box && viewport) {
        expect(box.width).toBeGreaterThan(20);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
        expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
      }

      await page.keyboard.press('Enter');
      await expect(page.locator('#main-content')).toBeFocused();
    });

    test(`${path} : axe, bonnes pratiques`, async ({ page }) => {
      await open(page, path);
      const { violations } = await new AxeBuilder({ page }).withTags(['best-practice']).analyze();
      expect(violations.map((v) => `${v.id} ×${v.nodes.length} : ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
    });
  }
});
