import { expect, test } from '@playwright/test';

const HERO = "Des systèmes d'IA, livrés comme du logiciel solide.";

/** Largeur qui dépasse de la fenêtre (0 si la page ne défile pas à l'horizontale). */
const overflowX = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;
const FEATURED = ['Kagoo OS', 'GOO AI', 'Onboarding Kagoo', 'UTECQ Academy', 'Solvilo'];

test.describe('accueil', () => {
  test('le titre principal porte la phrase de présentation, mots séparés', async ({ page }) => {
    await page.goto('/fr');
    const h1 = page.getByRole('heading', { level: 1 });
    await expect(h1).toHaveText(HERO);
    // Mots animés un par un : le nom accessible garde les espaces.
    await expect(h1).toHaveAccessibleName(HERO);
  });

  test('#travaux présente les cinq projets phares, dans l’ordre', async ({ page }) => {
    await page.goto('/fr');
    await expect(page.locator('#travaux article h3')).toHaveText(FEATURED);
    // Production : aucun emplacement « [..] », la tuile à motif reste seule.
    await expect(page.locator('#travaux')).not.toContainText('[');
  });

  test('sans préférence de mouvement, la présentation s’anime', async ({ page }) => {
    await page.goto('/fr', { waitUntil: 'load' });
    expect(await page.evaluate(() => document.getAnimations().length)).toBeGreaterThan(0);
  });

  test('« Détails » ouvre la fenêtre du projet ; Échap la ferme et rend le focus', async ({ page }) => {
    await page.goto('/fr');
    const button = page
      .locator('#travaux article')
      .nth(1)
      .getByRole('button', { name: /du projet GOO AI/ })
      .first();
    await button.click();
    const dialog = page.getByRole('dialog', { name: 'GOO AI' });
    await expect(dialog).toBeVisible();
    await expect.poll(() => dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
  });
});

test.describe('accueil sur petit écran', () => {
  test.skip(({ isMobile }) => !isMobile, 'défileur horizontal des projets phares');

  test('la page ne défile pas à l’horizontale, une fois toutes les cartes apparues', async ({ page }) => {
    await page.goto('/fr');
    const row = page.locator('#travaux .yv-pgrid');
    for (const card of await page.locator('#travaux article').all()) {
      await card.scrollIntoViewIfNeeded();
      await expect(card).toHaveAttribute('data-in', '');
    }
    // Retour au début du défileur : les cartes suivantes sont alors hors champ, à droite.
    await row.evaluate((element) => element.scrollTo({ left: 0 }));
    // Fin des transitions d'apparition (les animations en boucle, elles, ne finissent jamais).
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((animation) => animation instanceof CSSTransition)
          .map((animation) => animation.finished),
      ),
    );
    expect(await page.evaluate(overflowX)).toBe(0);
  });
});

test.describe('accueil sans JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('les cartes restent visibles', async ({ page }) => {
    await page.goto('/fr');
    await expect(page.locator('#travaux article').first()).toHaveCSS('opacity', '1');
  });
});

test.describe('accueil avec moins d’animations', () => {
  test.use({ reducedMotion: 'reduce' });

  test('aucune animation ne tourne', async ({ page }) => {
    await page.goto('/fr', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });

  test('la page ne défile pas à l’horizontale', async ({ page }) => {
    await page.goto('/fr', { waitUntil: 'load' });
    expect(await page.evaluate(overflowX)).toBe(0);
  });
});
