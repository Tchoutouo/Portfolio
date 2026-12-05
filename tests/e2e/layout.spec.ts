import { expect, test } from '@playwright/test';

test.describe('en-tête et retour en haut (bureau)', () => {
  test.skip(({ isMobile }) => isMobile, 'menu complet sur grand écran');

  test('le changement de langue garde la page, slug compris', async ({ page }) => {
    await page.goto('/fr/projets/kg-builder');
    const switcher = page.getByRole('group', { name: 'Langue du site' });
    await expect(switcher.getByRole('link', { name: 'Français' })).toHaveAttribute('aria-current', 'true');
    await switcher.getByRole('link', { name: 'English' }).click();
    await expect(page).toHaveURL(/\/en\/projects\/kg-builder$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('sur une page anglaise à slug, chaque lien de langue mène directement à sa page', async ({ page }) => {
    await page.goto('/en/projects/goo-ai');
    const switcher = page.getByRole('group', { name: 'Site language' });
    await expect(switcher.getByRole('link', { name: /English/ })).toHaveAttribute('href', '/en/projects/goo-ai');
    await expect(switcher.getByRole('link', { name: /Français/ })).toHaveAttribute('href', '/fr/projets/goo-ai');
  });

  test('l’entrée de la page courante porte aria-current="page"', async ({ page }) => {
    await page.goto('/fr/projets/kg-builder');
    const nav = page.getByRole('navigation', { name: 'Navigation principale' });
    await expect(nav.getByRole('link', { name: 'Projets' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    // Ancres : rendues par le Link de next-intl, préfixe de langue compris.
    await expect(nav.getByRole('link', { name: 'Compétences' })).toHaveAttribute('href', '/fr#competences');
    await expect(nav.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/fr/a-propos#contact');
  });

  test('le bouton de retour en haut apparaît après 640 px et ramène en haut', async ({ page }) => {
    await page.goto('/fr');
    // La page provisoire est courte : on l'allonge pour pouvoir défiler.
    await page.evaluate(() => {
      document.body.style.minHeight = '4000px';
    });
    const button = page.getByRole('button', { name: 'Revenir en haut de la page' });
    await expect(button).toBeHidden();
    await page.evaluate(() => window.scrollTo(0, 700));
    await expect(button).toBeVisible();
    await button.click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });
});

test.describe('menu mobile', () => {
  test.skip(({ isMobile }) => !isMobile, 'menu replié sur petit écran');

  test('s’ouvre, se ferme avec Échap et rend le focus au bouton', async ({ page }) => {
    await page.goto('/fr');
    const button = page.getByRole('button', { name: 'Menu' });
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await button.click();
    await expect(page.locator('#yv-menu')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Fermer' })).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(page.locator('#yv-menu')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
  });
});

test.describe('racine de la page', () => {
  test('coupe tout débordement horizontal, comme .yv-root dans les maquettes ; l’en-tête reste collant', async ({ page }) => {
    await page.goto('/fr');
    await page.evaluate(() => {
      const wide = document.createElement('div');
      wide.style.cssText = 'width: 3000px; height: 10px';
      document.querySelector('main')?.append(wide);
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect.poll(() => page.locator('.yv-navwrap').evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
  });
});

