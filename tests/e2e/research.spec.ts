import { expect, test, type Page } from '@playwright/test';

const list = (page: Page, name = 'Articles') => page.getByRole('region', { name });
const articles = (page: Page, name?: string) => list(page, name).locator('ol > li');

test.describe('page Publications', () => {
  test('/fr/recherche montre 2 articles et les filtres Tous, Publiés, Acceptés', async ({ page }) => {
    await page.goto('/fr/recherche');
    await expect(page.getByRole('heading', { level: 1, name: 'Publications' })).toBeVisible();
    await expect(articles(page)).toHaveCount(2);
    const group = list(page).getByRole('group', { name: 'Filtrer les articles' });
    // Le nombre d'articles de chaque filtre est affiché, mais hors du nom du bouton.
    await expect(group.getByRole('button')).toHaveText(['Tous2', 'Publiés1', 'Acceptés1']);
    await expect(group.getByRole('button', { name: 'Tous', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(list(page).getByRole('status')).toHaveText('2 articles affichés');
    // L'article en préparation (sans titre) est masqué, son statut aussi.
    await expect(page.locator('main')).not.toContainText('En préparation');
    await expect(page.locator('main')).not.toContainText('[');
  });

  test('« Publiés » ne garde que l’article de PFIA 2026, annoncé par le compteur', async ({ page }) => {
    await page.goto('/fr/recherche');
    const group = list(page).getByRole('group', { name: 'Filtrer les articles' });
    const published = group.getByRole('button', { name: 'Publiés', exact: true });
    await published.click();
    await expect(published).toHaveAttribute('aria-pressed', 'true');
    await expect(articles(page)).toHaveCount(1);
    await expect(list(page).getByRole('status')).toHaveText('1 article affiché');
    await expect(articles(page).getByRole('heading', { level: 3 })).toHaveText(
      "Approche hybride LLM–ontologie pour la création d'un graphe de connaissances d'expertise d'accidents aéronautiques",
    );
    await expect(articles(page)).toContainText('Publié');
    await group.getByRole('button', { name: 'Tous', exact: true }).click();
    await expect(articles(page)).toHaveCount(2);
  });

  test('sans DOI ni référence complète : « Bientôt disponible », et pas de « Citer »', async ({ page }) => {
    await page.goto('/fr/recherche');
    const soon = list(page).getByRole('link', { name: 'Bientôt disponible' });
    await expect(soon).toHaveCount(2);
    await expect(soon.first()).toHaveAttribute('aria-disabled', 'true');
    // Pas d'adresse : rien à suivre, ni au clic ni au clavier.
    expect(await soon.first().getAttribute('href')).toBeNull();
    await expect(list(page).getByRole('button', { name: /Citer/ })).toHaveCount(0);
  });

  test('les trois thèmes de recherche', async ({ page }) => {
    await page.goto('/fr/recherche');
    const themes = page.locator('main .pub-themes > li');
    await expect(themes).toHaveCount(3);
    await expect(themes.first()).toContainText('Graphes de connaissances et ontologies');
  });

  test('en anglais, la glose anglaise suit le titre resté en français', async ({ page }) => {
    await page.goto('/en/research');
    const first = articles(page, 'Papers').first();
    await expect(first.getByRole('heading', { level: 3 })).toHaveAttribute('lang', 'fr');
    await expect(first.getByRole('heading', { level: 3 })).toHaveText(/^GraphRAG Hybride pour le Cancer du Sein/);
    await expect(first).toContainText('Hybrid GraphRAG for breast cancer: Gower-distance clustering, medoid routing and survival association.');
    await expect(list(page, 'Papers').getByRole('status')).toHaveText('2 papers shown');
    await expect(list(page, 'Papers').getByRole('link', { name: 'Coming soon' })).toHaveCount(2);
  });
});

test.describe('page Publications sur téléphone', () => {
  test.skip(({ isMobile }) => !isMobile, 'petits écrans');

  test('un article tient sur une colonne, sans rien couper', async ({ page }) => {
    await page.goto('/fr/recherche');
    const first = articles(page).first();
    const year = await first.getByText('2027', { exact: true }).boundingBox();
    const venue = await first.getByText(/^EGC 2027/).boundingBox();
    if (!year || !venue) throw new Error('année ou lieu introuvable');
    // L'année passe au-dessus du reste de l'article.
    expect(venue.y).toBeGreaterThan(year.y + year.height);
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
