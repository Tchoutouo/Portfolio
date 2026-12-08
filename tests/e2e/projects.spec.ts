import { expect, test, type Page } from '@playwright/test';
import { revealed } from './support/motion';

const section = (page: Page) => page.locator('#travaux');
const cards = (page: Page) => section(page).locator('.yv-pgrid article');
const status = (page: Page) => section(page).getByRole('status');
const filters = (page: Page, name: string) => section(page).getByRole('group', { name });

test.describe('page Projets', () => {
  test('/fr/projets montre les 16 projets et le compteur', async ({ page }) => {
    await page.goto('/fr/projets');
    await expect(page.getByRole('heading', { level: 1, name: 'Projets' })).toBeVisible();
    await expect(cards(page)).toHaveCount(16);
    await expect(status(page)).toHaveText('16 projets affichés');
    const group = filters(page, 'Filtrer les projets');
    // Le nombre de projets de chaque filtre est affiché, mais hors du nom du bouton.
    await expect(group.getByRole('button')).toHaveText(['Tous16', 'IA7', 'ERP et SaaS3', 'Web4', 'Data2']);
    await expect(group.getByRole('button', { name: 'Tous', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });

  test('« IA » laisse 7 cartes, annoncées par le compteur', async ({ page }) => {
    await page.goto('/fr/projets');
    const group = filters(page, 'Filtrer les projets');
    const ia = group.getByRole('button', { name: 'IA', exact: true });
    await ia.click();
    await expect(ia).toHaveAttribute('aria-pressed', 'true');
    await expect(group.getByRole('button', { name: 'Tous', exact: true })).toHaveAttribute('aria-pressed', 'false');
    await expect(cards(page)).toHaveCount(7);
    await expect(status(page)).toHaveText('7 projets affichés');
    await expect(cards(page).getByRole('heading', { name: 'GOO AI' })).toBeVisible();
    await expect(cards(page).getByRole('heading', { name: 'Kagoo OS' })).toHaveCount(0);
    // Retour à « Tous ».
    await group.getByRole('button', { name: 'Tous', exact: true }).click();
    await expect(cards(page)).toHaveCount(16);
    await expect(status(page)).toHaveText('16 projets affichés');
  });

  test('/en/projects : « AI » affiche « 7 projects shown »', async ({ page }) => {
    await page.goto('/en/projects');
    await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeVisible();
    await filters(page, 'Filter projects').getByRole('button', { name: 'AI', exact: true }).click();
    await expect(status(page)).toHaveText('7 projects shown');
    await expect(cards(page)).toHaveCount(7);
  });

  test('« Détails » ouvre la fenêtre du projet et rend le focus en fermant', async ({ page }) => {
    await page.goto('/fr/projets');
    const card = cards(page).filter({ has: page.getByRole('heading', { name: 'Solvilo' }) });
    const open = card.getByRole('button', { name: 'Détails du projet Solvilo' }).first();
    await revealed(open);
    await open.click();
    const dialog = page.getByRole('dialog', { name: 'Solvilo' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();
  });
});

test.describe('page Projets sur téléphone', () => {
  test.skip(({ isMobile }) => !isMobile, 'mise en page des petits écrans');

  test('les cartes s’empilent sur une colonne, sans défilement horizontal', async ({ page }) => {
    await page.goto('/fr/projets');
    const first = await cards(page).nth(0).boundingBox();
    const second = await cards(page).nth(1).boundingBox();
    if (!first || !second) throw new Error('cartes introuvables');
    expect(second.y).toBeGreaterThan(first.y + first.height);
    expect(Math.abs(second.x - first.x)).toBeLessThan(1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBe(0);
  });
});
