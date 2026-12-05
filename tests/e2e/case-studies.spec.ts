import { expect, test, type Page } from '@playwright/test';

const nextLink = (page: Page, label: RegExp) => page.locator('main').getByRole('link', { name: label });
const facts = (page: Page) => page.getByRole('complementary', { name: 'Fiche du projet' });

/** Fait défiler la page jusqu'à placer le titre de section à `top` px du haut de l'écran. */
async function scrollHeadingTo(page: Page, name: string, top: number) {
  const heading = page.getByRole('heading', { level: 2, name });
  await heading.evaluate((el, y) => window.scrollBy({ top: el.getBoundingClientRect().top - y, behavior: 'instant' }), top);
  const box = await heading.boundingBox();
  if (!box) throw new Error(`titre « ${name} » introuvable`);
  return box;
}

test.describe('études de cas', () => {
  test('« Étude de cas suivante » enchaîne KG-Builder, GOO AI, Solvilo, puis revient', async ({ page }) => {
    await page.goto('/fr/projets/kg-builder');
    await expect(page.getByRole('heading', { level: 1, name: 'KG-Builder' })).toBeVisible();
    await nextLink(page, /^Étude de cas suivante/).click();
    await expect(page).toHaveURL(/\/fr\/projets\/goo-ai$/);
    await expect(page.getByRole('heading', { level: 1, name: 'GOO AI' })).toBeVisible();
    await expect(page.locator('main').getByText('Projet réalisé en équipe')).toBeVisible();
    await nextLink(page, /^Étude de cas suivante/).click();
    await expect(page).toHaveURL(/\/fr\/projets\/solvilo$/);
    await nextLink(page, /^Étude de cas suivante/).click();
    await expect(page).toHaveURL(/\/fr\/projets\/kg-builder$/);
  });

  test('une étude de cas montre sa fiche et ses seules sections remplies', async ({ page }) => {
    await page.goto('/fr/projets/kg-builder');
    const crumb = page.getByRole('navigation', { name: "Fil d'Ariane" });
    await expect(crumb.getByRole('link', { name: 'Projets' })).toHaveAttribute('href', '/fr/projets');
    await expect(crumb.locator('[aria-current="page"]')).toHaveText('KG-Builder');
    // Contexte, Problème et « Ce que j'en retiens » manquent en production : pas de section.
    await expect(page.locator('main h2')).toHaveText(['Architecture', 'Démarche', 'Résultats']);
    await expect(facts(page).locator('dt')).toHaveText(['Modèles comparés', 'Meilleur résultat']);
    const code = facts(page).getByRole('link', { name: 'Code source' });
    await expect(code).toHaveAttribute('href', 'https://github.com/Tchoutouo/KG-Builder');
    await expect(code).toHaveAttribute('target', '_blank');
    // Les scores par modèle manquent : pas de tableau.
    await expect(page.getByRole('table')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('[');
  });

  test('/fr/projets/bizen : page légère, sans section « Contexte »', async ({ page }) => {
    await page.goto('/fr/projets/bizen');
    await expect(page.getByRole('heading', { level: 1, name: 'Bizen' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Contexte' })).toHaveCount(0);
    await expect(page.locator('main')).toContainText("Agent IA d'accompagnement à la création d'entreprise.");
    await expect(facts(page).locator('dt')).toHaveText(['Point clé', 'Récapitulatif des compétences utilisées']);
    await expect(facts(page)).toContainText('FastAPI');
    await expect(page.locator('main')).not.toContainText('[');
    await nextLink(page, /^Projet suivant/).click();
    await expect(page).toHaveURL(/\/fr\/projets\/gtsrb-cnn$/);
  });

  test('/fr/projets/inconnu répond 404', async ({ page }) => {
    const response = await page.goto('/fr/projets/inconnu');
    expect(response?.status()).toBe(404);
  });

  test('en anglais, « Next case study » mène de GOO AI à Solvilo', async ({ page }) => {
    await page.goto('/en/projects/goo-ai');
    await nextLink(page, /^Next case study/).click();
    await expect(page).toHaveURL(/\/en\/projects\/solvilo$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Solvilo' })).toBeVisible();
  });
});

test.describe('pages de projet sur grand écran', () => {
  test.skip(({ isMobile }) => isMobile, 'grands écrans');

  test('la fiche reste visible à côté du récit pendant la lecture', async ({ page }) => {
    await page.goto('/fr/projets/kg-builder');
    await scrollHeadingTo(page, 'Démarche', 150);
    const aside = await facts(page).boundingBox();
    expect(aside?.y).toBeCloseTo(96, 0);
  });
});

test.describe('pages de projet sur téléphone', () => {
  test.skip(({ isMobile }) => !isMobile, 'petits écrans');

  test('la fiche, au-dessus du récit, défile avec lui sans le recouvrir', async ({ page }) => {
    await page.goto('/fr/projets/kg-builder');
    const title = await scrollHeadingTo(page, 'Démarche', 150);
    const aside = await facts(page).boundingBox();
    if (!aside) throw new Error('fiche introuvable');
    expect(aside.y + aside.height).toBeLessThanOrEqual(title.y);
  });

  test('rien n’est coupé au bord de l’écran', async ({ page }) => {
    for (const slug of ['kg-builder', 'goo-ai', 'solvilo', 'bizen']) {
      await page.goto(`/fr/projets/${slug}`);
      // La racine coupe tout débordement (overflow-x: clip) : on cherche donc les éléments qui
      // dépassent l'écran hors d'un conteneur qui les fait défiler ou les rogne lui-même.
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
      expect(cut, slug).toEqual([]);
    }
  });
});
