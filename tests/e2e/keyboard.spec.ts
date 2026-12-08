import { expect, test, type Page } from '@playwright/test';

/**
 * Clavier : chaque arrêt de la touche Tab montre un indicateur de focus et n'est jamais caché,
 * par exemple sous l'en-tête collant en remontant avec Maj+Tab (WCAG 2.4.7 et 2.4.11). Les
 * panneaux suivent la taille de la fenêtre : le menu au-delà de 1024 px, l'assistant à 760 px.
 */

const WALK_PAGES = ['/fr', '/en/projects', '/fr/projets/solvilo', '/fr/a-propos', '/fr/recherche', '/fr/blog', '/fr/nimporte'];
const MAX_STOPS = 200;
const BACK_STOPS = 40;

type Stop = { key: string; label: string; indicator: boolean; visible: boolean };

/** Mémorise l'apparence de chaque élément focalisable avant le parcours, pour comparer au focus. */
async function snapshotFocusables(page: Page) {
  await page.evaluate(() => {
    const looks = new Map<Element, string>();
    const look = (el: Element) => {
      const s = getComputedStyle(el);
      return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor, s.color, s.textDecorationLine].join('|');
    };
    for (const el of document.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex]')) looks.set(el, look(el));
    Object.assign(window, { __looks: looks, __look: look });
  });
}

/** L'élément qui a le focus : son indicateur, et s'il est visible au centre de sa partie affichée. */
async function inspectFocus(page: Page): Promise<Stop | null> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body || el === document.documentElement) return null;
    const { __looks: looks, __look: look } = window as unknown as { __looks: Map<Element, string>; __look: (el: Element) => string };
    // Indicateur : l'apparence change au focus (contour, ombre, bordure, fond, couleur, soulignement).
    // Un élément créé après le relevé est accepté tel quel.
    const changed = looks.has(el) ? looks.get(el) !== look(el) : true;
    const rect = el.getBoundingClientRect();
    const left = Math.max(rect.left, 0);
    const right = Math.min(rect.right, window.innerWidth);
    const top = Math.max(rect.top, 0);
    const bottom = Math.min(rect.bottom, window.innerHeight);
    let visible = false;
    if (right > left && bottom > top) {
      const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
      visible = hit !== null && (hit === el || el.contains(hit));
    }
    const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
    const classes = typeof el.className === 'string' ? el.className.split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '';
    const key = `${el.tagName}|${el.id}|${name}|${Math.round(rect.top + window.scrollY)}|${Math.round(rect.left)}`;
    return { key, label: `${el.tagName.toLowerCase()}${classes ? '.' + classes : ''} « ${name} »`, indicator: changed, visible };
  });
}

test.describe('clavier', () => {
  for (const path of WALK_PAGES) {
    test(`${path} : parcours au clavier, indicateur visible, jamais masqué`, async ({ page, browserName }) => {
      test.setTimeout(90_000);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      await expect(page.locator('main')).toBeVisible();
      await snapshotFocusables(page);

      const problems: string[] = [];
      // Le WebKit de Playwright (WPE, Linux) ne fait pas défiler la page vers l'élément qui prend le
      // focus au clavier : jamais pour un champ de texte, même sur une page sans le CSS ni le
      // JavaScript du site, et par intermittence pour un bouton. On n'y vérifie que l'indicateur.
      const checkHidden = browserName !== 'webkit';
      const check = (stop: Stop, direction: string) => {
        if (!stop.indicator) problems.push(`${direction} sans indicateur : ${stop.label}`);
        if (checkHidden && !stop.visible) problems.push(`${direction} masqué : ${stop.label}`);
      };

      let first: string | null = null;
      let stops = 0;
      for (; stops < MAX_STOPS; stops++) {
        await page.keyboard.press('Tab');
        const stop = await inspectFocus(page);
        if (stop === null || stop.key === first) break;
        first ??= stop.key;
        check(stop, 'Tab');
      }
      expect(stops, 'le parcours doit sortir de la page avant la limite').toBeLessThan(MAX_STOPS);

      for (let i = 0; i < BACK_STOPS; i++) {
        await page.keyboard.press('Shift+Tab');
        const stop = await inspectFocus(page);
        if (stop === null) break;
        check(stop, 'Maj+Tab');
      }
      expect([...new Set(problems)]).toEqual([]);
    });
  }

  test('cartes de projet : un seul bouton « Détails » par carte, à toute largeur', async ({ page, isMobile }) => {
    test.skip(isMobile, 'fenêtre d’ordinateur redimensionnée');
    for (const width of [1440, 1100, 800, 600]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/fr/projets');
      const card = page.locator('.yv-pgrid article').filter({ has: page.getByRole('heading', { name: 'Solvilo' }) }).first();
      await expect(card.getByRole('button', { name: 'Détails du projet Solvilo' }), `${width} px`).toHaveCount(1);
    }
  });

  test('menu : se ferme quand la fenêtre dépasse 1024 px', async ({ page, isMobile }) => {
    test.skip(isMobile, 'fenêtre d’ordinateur redimensionnée');
    await page.setViewportSize({ width: 900, height: 900 });
    await page.goto('/fr');
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(page.locator('#yv-menu')).toBeVisible();
    await page.setViewportSize({ width: 1100, height: 900 });
    await expect(page.locator('#yv-menu')).toHaveCount(0);
    await page.setViewportSize({ width: 900, height: 900 });
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  test('menu : aria-controls ne vise jamais un élément absent', async ({ page, isMobile }) => {
    test.skip(isMobile, 'fenêtre d’ordinateur redimensionnée');
    await page.setViewportSize({ width: 900, height: 900 });
    await page.goto('/fr');
    const button = page.locator('header button[aria-expanded]');
    for (const state of ['fermé', 'ouvert']) {
      if (state === 'ouvert') await button.click();
      const controls = await button.getAttribute('aria-controls');
      if (controls) await expect(page.locator(`#${controls}`), state).toHaveCount(1);
    }
  });

  test('assistant sur petit écran : fenêtre modale, page inerte', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'petit écran');
    await page.goto('/fr');
    const launcher = page.getByRole('button', { name: 'Demandez à mon assistant' });
    await launcher.click();
    const dialog = page.getByRole('dialog', { name: "L'assistant d'Yvan" });
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(await page.locator('main').evaluate((el) => el.closest('[inert]') !== null)).toBe(true);

    for (let i = 1; i <= 25; i++) {
      await page.keyboard.press('Tab');
      const where = await page.evaluate(() => {
        const active = document.activeElement;
        if (!active || active === document.body) return 'navigateur';
        return active.closest('[role="dialog"]') ? 'panneau' : 'page';
      });
      expect(where, `Tab n° ${i}`).not.toBe('page');
    }

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.locator('[inert]')).toHaveCount(0);
    await expect(launcher).toBeFocused();
  });

  test('assistant sur grand écran : panneau non modal', async ({ page, isMobile }) => {
    test.skip(isMobile, 'grand écran');
    await page.goto('/fr');
    await page.getByRole('button', { name: 'Demandez à mon assistant' }).click();
    await expect(page.getByRole('dialog', { name: "L'assistant d'Yvan" })).toHaveAttribute('aria-modal', 'false');
    await expect(page.locator('[inert]')).toHaveCount(0);
  });

  test('assistant : la fenêtre passe de 390 à 1000 px, panneau ouvert, la page redevient active', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'part d’un petit écran');
    await page.goto('/fr');
    await page.getByRole('button', { name: 'Demandez à mon assistant' }).click();
    const dialog = page.getByRole('dialog', { name: "L'assistant d'Yvan" });
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    await page.setViewportSize({ width: 1000, height: 844 });
    await expect(dialog).toHaveAttribute('aria-modal', 'false');
    await expect(page.locator('[inert]')).toHaveCount(0);
  });
});
