import { expect, test } from '@playwright/test';

test.describe('blog', () => {
  test('/fr/blog sans article publié : « Premiers articles bientôt », ni carte ni filtre', async ({ page }) => {
    await page.goto('/fr/blog');
    await expect(page.getByRole('heading', { level: 1, name: 'Blog' })).toBeVisible();
    await expect(page.locator('main')).toContainText('Premiers articles bientôt');
    // Aucune carte d'article : aucun lien vers un article, ni carte d'emplacement.
    await expect(page.locator('main a[href^="/fr/blog/"]')).toHaveCount(0);
    await expect(page.getByRole('group', { name: 'Filtrer par thème' })).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('[');
  });

  test('l’article d’exemple, en brouillon, n’est pas construit : 404', async ({ page }) => {
    expect((await page.goto('/fr/blog/exemple-article'))?.status()).toBe(404);
    expect((await page.goto('/en/blog/exemple-article'))?.status()).toBe(404);
  });

  test('/en/blog : « First articles coming soon »', async ({ page }) => {
    await page.goto('/en/blog');
    await expect(page.getByRole('heading', { level: 1, name: 'Blog' })).toBeVisible();
    await expect(page.locator('main')).toContainText('First articles coming soon');
    await expect(page.locator('main a[href^="/en/blog/"]')).toHaveCount(0);
  });
});

test.describe('blog sur grand écran', () => {
  test.skip(({ isMobile }) => isMobile, 'grands écrans');

  test('« Blog » est la page courante du menu', async ({ page }) => {
    await page.goto('/fr/blog');
    const nav = page.getByRole('banner').getByRole('navigation', { name: 'Navigation principale' });
    await expect(nav.getByRole('link', { name: 'Blog' })).toHaveAttribute('aria-current', 'page');
  });
});

test.describe('blog sur téléphone', () => {
  test.skip(({ isMobile }) => !isMobile, 'petits écrans');

  test('rien n’est coupé au bord de l’écran', async ({ page }) => {
    await page.goto('/fr/blog');
    const cut = await page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      const contained = (el: Element) => {
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          if (getComputedStyle(p).overflowX !== 'visible') return true;
        }
        return false;
      };
      return [...document.querySelectorAll('main *')]
        .filter((el) => el.getBoundingClientRect().right > width + 1 && !contained(el))
        .map((el) => `${el.tagName.toLowerCase()}.${el.getAttribute('class') ?? ''}`)
        .slice(0, 5);
    });
    expect(cut).toEqual([]);
  });
});
