import { expect, test } from '@playwright/test';
import { revealed } from './support/motion';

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

  test('aucun argument de message n’est laissé brut, « {email} » par exemple', async ({ page }) => {
    for (const path of ['/fr', '/en']) {
      await page.goto(path);
      expect(await page.locator('body').innerText()).not.toMatch(/\{\w+\}/);
    }
  });

  test('sans préférence de mouvement, la présentation s’anime', async ({ page }) => {
    await page.goto('/fr', { waitUntil: 'load' });
    expect(await page.evaluate(() => document.getAnimations().length)).toBeGreaterThan(0);
  });

  test('#competences : l’anneau orange nomme les projets qui utilisent la compétence', async ({ page }) => {
    await page.goto('/fr');
    const skills = page.locator('#competences');
    await expect(skills.getByRole('heading', { level: 3 }).first()).toHaveText('Langages');
    // Ce qu'entend un lecteur d'écran ; l'info-bulle du survol (aria-hidden) n'en fait pas partie.
    await expect(skills.getByRole('listitem').filter({ hasText: 'Python' })).toMatchAriaSnapshot(
      // L'espace avant la virgule vient du texte .yv-sr, positionné en absolu : rien à l'oral.
      '- listitem: /Python ?, utilisé dans KG-Builder, Agent-DMS, GOO AI/',
    );
    // Sans projet, pas de mention.
    await expect(skills.getByRole('listitem').filter({ hasText: /^Java$/ })).toMatchAriaSnapshot('- listitem: Java');
  });

  test('#services présente les cinq services, puis l’appel à écrire', async ({ page }) => {
    await page.goto('/fr');
    const services = page.locator('#services');
    await expect(services.locator('article h3')).toHaveText([
      'Développement logiciel',
      "Intégration d'IA",
      'Agents IA',
      'Recherche scientifique',
      'Formation en IA',
      'Un produit, un agent ou une formation à organiser ?',
    ]);
    await expect(services.getByRole('link', { name: 'Écrire un message' })).toHaveAttribute('href', '#message');
    await expect(services.getByRole('link', { name: 'Voir les projets' })).toHaveAttribute('href', '/fr/projets');
  });

  test('« Travailler ensemble » : la photo d’Yvan et ses coordonnées', async ({ page }) => {
    await page.goto('/fr');
    const work = page.locator('#travailler');
    await expect(work.getByRole('heading', { level: 2 })).toHaveText('Contact');
    await expect(work.getByRole('img', { name: "Portrait d'Yvan Valdes Tchoutouo Tcheunjio" })).toBeVisible();
    await expect(work.getByRole('link', { name: 'Valdes Tchoutouo' })).toHaveAttribute('href', /linkedin\.com\/in\//);
    await expect(work.getByRole('link', { name: '+84 858 754 003' })).toHaveAttribute('href', 'tel:+84858754003');
    // L'adresse professionnelle n'est pas encore configurée : en production, elle n'apparaît pas.
    await expect(work).not.toContainText('contact@yvaltt.com');
    await expect(work).not.toContainText('[');
  });

  test('« Détails » ouvre la fenêtre du projet ; Échap la ferme et rend le focus', async ({ page }) => {
    await page.goto('/fr');
    const button = page
      .locator('#travaux article')
      .nth(1)
      .getByRole('button', { name: /du projet GOO AI/ })
      .first();
    await revealed(button);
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
