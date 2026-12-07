import { expect, test, type Page } from '@playwright/test';

const onThisPage = (page: Page) => page.getByRole('navigation', { name: 'Sur cette page' });
const timeline = (page: Page) => page.locator('#parcours');
/** Part remplie de la ligne centrale du parcours (0 à 1). */
const fillRatio = (page: Page) =>
  timeline(page)
    .locator('[data-tlfill]')
    .evaluate((el) => el.getBoundingClientRect().height / (el.parentElement?.getBoundingClientRect().height ?? 1));

test.describe('page À propos', () => {
  test('/fr/a-propos se présente et renvoie vers ses trois sections', async ({ page }) => {
    await page.goto('/fr/a-propos');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bonjour, je suis Yvan.');
    const links = onThisPage(page).getByRole('link');
    await expect(links).toHaveCount(3);
    expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual(['#parcours', '#formations', '#contact']);
    await expect(links.first()).toHaveAccessibleName('Parcours Recherche à gauche, expériences à droite');
    for (const id of ['parcours', 'formations', 'contact']) await expect(page.locator(`#${id}`)).toHaveCount(1);
  });

  test('le parcours compte 13 entrées sur 7 rangées, et les formations 4', async ({ page }) => {
    await page.goto('/fr/a-propos');
    await expect(timeline(page).getByRole('heading', { level: 2, name: 'Parcours' })).toBeVisible();
    await expect(timeline(page).locator('article')).toHaveCount(13);
    await expect(timeline(page).locator('.yv-tlrow')).toHaveCount(7);
    // Recherche à gauche, expérience à droite : la catégorie se lit aussi au lecteur d'écran.
    const first = timeline(page).locator('.yv-tlrow').first().locator('article');
    await expect(first.nth(0)).toContainText('Recherche');
    await expect(first.nth(0).getByRole('heading', { level: 3 })).toHaveText('Troisième article');
    await expect(first.nth(1)).toContainText('Expérience');
    // La dernière rangée n'a qu'une entrée de recherche.
    await expect(timeline(page).locator('.yv-tlrow').last().locator('article')).toHaveCount(1);
    const education = page.locator('#formations ol > li');
    await expect(education).toHaveCount(4);
    await expect(education.first().getByRole('heading', { level: 3 })).toHaveText("Diplôme d'ingénieur en génie logiciel");
  });

  test('en production, ni lien de CV ni repère de contenu manquant', async ({ page }) => {
    await page.goto('/fr/a-propos');
    await expect(page.locator('main').getByRole('link', { name: /CV/ })).toHaveCount(0);
    await expect(page.locator('main').getByRole('link', { name: /Scholar/ })).toHaveCount(0);
    await expect(page.locator('main').getByRole('link', { name: 'GitHub (nouvel onglet)', exact: true })).toHaveAttribute('href', 'https://github.com/Tchoutouo');
    await expect(page.locator('main')).not.toContainText('[');
    // Le lieu d'IAI-Cameroun garde sa partie connue, sans l'année manquante.
    await expect(page.locator('#formations ol > li').first()).toContainText('Cameroun');
  });

  test('« Parcours » amène son titre sous l’en-tête, sans qu’il le cache', async ({ page }) => {
    await page.goto('/fr/a-propos');
    await onThisPage(page).getByRole('link', { name: /^Parcours/ }).click();
    await expect(page).toHaveURL(/#parcours$/);
    const header = await page.getByRole('banner').boundingBox();
    const title = timeline(page).getByRole('heading', { level: 2, name: 'Parcours' });
    await expect(title).toBeInViewport();
    const box = await title.boundingBox();
    if (!header || !box) throw new Error('en-tête ou titre introuvable');
    expect(box.y).toBeGreaterThanOrEqual(header.y + header.height);
  });

  test('/en/about : « Hi, I’m Yvan. » et les mêmes entrées', async ({ page }) => {
    await page.goto('/en/about');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText("Hi, I'm Yvan.");
    await expect(page.getByRole('navigation', { name: 'On this page' }).getByRole('link')).toHaveCount(3);
    await expect(timeline(page).locator('article')).toHaveCount(13);
  });
});

test.describe('page À propos sur grand écran', () => {
  test.skip(({ isMobile }) => isMobile, 'grands écrans');

  test('le lien Contact de l’en-tête mène à la section #contact de la page', async ({ page }) => {
    await page.goto('/fr/a-propos');
    const banner = page.getByRole('banner');
    await expect(banner.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'À propos' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    const cta = banner.getByRole('link', { name: 'Me contacter' });
    await expect(cta).toHaveAttribute('href', '/fr/a-propos#contact');
    await cta.click();
    await expect(page).toHaveURL(/\/fr\/a-propos#contact$/);
    const contact = page.locator('#contact');
    await expect(contact.getByRole('heading', { level: 2, name: 'Contact' })).toBeInViewport();
  });

  test('la ligne centrale du parcours suit la lecture', async ({ page }) => {
    await page.goto('/fr/a-propos');
    // Au chargement, le parcours est sous la ligne de flottaison : rien n'est rempli.
    expect(await fillRatio(page)).toBe(0);
    // Milieu du parcours à 62 % de la hauteur de l'écran : moitié remplie.
    await timeline(page)
      .locator('[data-tl]')
      .evaluate((el) => {
        const r = el.getBoundingClientRect();
        window.scrollBy({ top: r.top + r.height / 2 - window.innerHeight * 0.62, behavior: 'instant' });
      });
    await expect.poll(() => fillRatio(page)).toBeCloseTo(0.5, 1);
    // Parcours entièrement lu : ligne pleine.
    await timeline(page)
      .locator('[data-tl]')
      .evaluate((el) => window.scrollBy({ top: el.getBoundingClientRect().bottom - window.innerHeight * 0.3, behavior: 'instant' }));
    await expect.poll(() => fillRatio(page)).toBe(1);
  });

  test('mouvement réduit : la ligne est pleine d’emblée', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/fr/a-propos');
    expect(await fillRatio(page)).toBe(1);
  });
});

test.describe('page À propos sur téléphone', () => {
  test.skip(({ isMobile }) => !isMobile, 'petits écrans');

  test('les entrées s’empilent, chacune avec sa catégorie visible', async ({ page }) => {
    // Sans animation : les cartes pas encore apparues sont décalées de ±24 px.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/fr/a-propos');
    const row = timeline(page).locator('.yv-tlrow').first();
    const left = await row.locator('article').nth(0).boundingBox();
    const right = await row.locator('article').nth(1).boundingBox();
    if (!left || !right) throw new Error('entrées introuvables');
    expect(Math.abs(left.x - right.x)).toBeLessThan(1);
    expect(right.y).toBeGreaterThan(left.y + left.height);
    await expect(row.locator('article').nth(0).getByText('Recherche', { exact: true })).toBeVisible();
  });

  test('la légende des deux colonnes disparaît : chaque carte porte sa catégorie', async ({ page }) => {
    await page.goto('/fr/a-propos');
    await expect(timeline(page).getByText('Publications et projets de recherche', { exact: true })).toBeHidden();
    await expect(timeline(page).getByText('Postes, missions et engagements', { exact: true })).toBeHidden();
  });

  test('rien n’est coupé au bord de l’écran', async ({ page }) => {
    // Sans animation : on mesure la mise en page, pas l'état de départ des apparitions.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/fr/a-propos');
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
