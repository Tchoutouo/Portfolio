import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** Le serveur de test n'a pas de clé OpenAI : l'assistant répond en mode démonstration. */
test.describe('API de l’assistant', () => {
  test('question valide : 200, flux NDJSON qui finit par done', async ({ request }) => {
    const response = await request.post('/api/assistant', { data: { question: 'Parle-moi de Solvilo', locale: 'fr' } });
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('application/x-ndjson; charset=utf-8');
    const events = (await response.text())
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    expect(events[0].text).toContain('Solvilo');
    expect(events.at(-1)).toEqual({ type: 'done' });
  });

  test('question vide : 400', async ({ request }) => {
    const response = await request.post('/api/assistant', { data: { question: '  ', locale: 'fr' } });
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: 'invalid' });
  });

  test('Origin d’un autre site : 403', async ({ request }) => {
    const response = await request.post('/api/assistant', {
      data: { question: 'Qui ?', locale: 'fr' },
      headers: { origin: 'https://evil.example' },
    });
    expect(response.status()).toBe(403);
  });
});

const SUGGESTIONS_FR = ['Quelles sont ses compétences en IA ?', 'Parle-moi de Solvilo', 'Ses publications', 'Est-il disponible ?', 'Comment le contacter ?'];

/** Ouvre la page dans un thème, sans animation ; renvoie le lanceur et le dialogue. */
async function openPage(page: Page, path: string, theme: 'dark' | 'light' = 'dark') {
  await page.addInitScript((value) => localStorage.setItem('yv-theme', value), theme);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(path);
  const en = path.startsWith('/en');
  return {
    launcher: page.getByRole('button', { name: en ? 'Ask my assistant' : 'Demandez à mon assistant' }),
    dialog: page.getByRole('dialog', { name: en ? "Yvan's assistant" : "L'assistant d'Yvan" }),
  };
}

test.describe('widget de l’assistant', () => {
  test('/fr : lanceur au repos ; à l’ouverture, saisie active, accueil, 5 suggestions ; la saisie met l’avatar à l’écoute', async ({ page }) => {
    const { launcher, dialog } = await openPage(page, '/fr');
    await expect(launcher).toBeVisible();
    await expect(launcher.locator('.yv-av')).toHaveAttribute('data-state', 'idle');
    await launcher.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('textbox')).toBeFocused();
    await expect(dialog.getByRole('log')).toContainText("Je suis l'assistant IA d'Yvan");
    for (const label of SUGGESTIONS_FR) await expect(dialog.getByRole('button', { name: label })).toBeVisible();
    await dialog.getByRole('textbox').fill('Bonjour');
    await expect(dialog.getByText('Vous écoute…')).toBeVisible();
    await expect(dialog.locator('.yv-av')).toHaveAttribute('data-state', 'listening');
  });

  test('une suggestion : bulle du visiteur, réflexion, réponse avec sa source, retour au repos ; Échap ferme et garde la conversation', async ({ page }) => {
    const { launcher, dialog } = await openPage(page, '/fr');
    await launcher.click();
    await dialog.getByRole('button', { name: 'Parle-moi de Solvilo' }).click();
    const log = dialog.getByRole('log');
    await expect(log.locator('[data-who="me"]')).toContainText('Parle-moi de Solvilo');
    await expect(dialog.locator('.yv-av')).toHaveAttribute('data-state', 'thinking');
    await expect(dialog.getByRole('button', { name: 'Ses publications' })).toBeHidden();
    await expect(log.locator('[data-who="bot"]').last()).toContainText('Solvilo est une plateforme');
    await expect(log.getByRole('link', { name: 'Solvilo' })).toHaveAttribute('href', '/fr/projets/solvilo');
    await expect(dialog.locator('.yv-av')).toHaveAttribute('data-state', 'idle', { timeout: 10_000 });

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(launcher).toBeFocused();
    await launcher.click();
    await expect(dialog.getByRole('log')).toContainText('Solvilo est une plateforme');
  });

  test('Échap avec le focus hors du panneau : le panneau se ferme, le focus reste en place', async ({ page, isMobile }) => {
    // Sous 760 px, le panneau est modal : la page est inerte et le focus ne peut pas en sortir
    // (keyboard.spec.ts, « assistant sur petit écran »).
    test.skip(isMobile, 'grands écrans : panneau non modal');
    const { launcher, dialog } = await openPage(page, '/fr');
    await launcher.click();
    await expect(dialog).toBeVisible();
    const logo = page.locator('.yv-navwrap a').first();
    await logo.focus();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(logo).toBeFocused();
  });

  test('/en : réponse en anglais, source en anglais', async ({ page }) => {
    const { launcher, dialog } = await openPage(page, '/en');
    await launcher.click();
    await dialog.getByRole('button', { name: 'Tell me about Solvilo' }).click();
    await expect(dialog.getByRole('log').locator('[data-who="bot"]').last()).toContainText('Solvilo is an AI-assisted');
    await expect(dialog.getByRole('link', { name: 'Solvilo' })).toHaveAttribute('href', '/en/projects/solvilo');
  });

  test('question tapée puis Entrée : l’adresse de contact du profil', async ({ page }) => {
    const { launcher, dialog } = await openPage(page, '/fr');
    await launcher.click();
    await dialog.getByRole('textbox').fill('Comment le contacter ?');
    await page.keyboard.press('Enter');
    await expect(dialog.getByRole('log').locator('[data-who="bot"]').last()).toContainText('yvantchoutouo13@gmail.com');
  });

  test('pendant une réponse, le journal est aria-busy ; la question suivante envoie l’échange précédent', async ({ page }) => {
    const { launcher, dialog } = await openPage(page, '/fr');
    await launcher.click();
    await dialog.getByRole('button', { name: 'Parle-moi de Solvilo' }).click();
    const log = dialog.getByRole('log');
    await expect(log).toHaveAttribute('aria-busy', 'true');
    await expect(log.locator('[data-who="bot"]').last()).toContainText('Solvilo est une plateforme');
    await expect(log).toHaveAttribute('aria-busy', 'false');

    const sent = page.waitForRequest((request) => request.url().endsWith('/api/assistant'));
    await dialog.getByRole('textbox').fill('Et ses publications ?');
    await page.keyboard.press('Enter');
    const body = (await sent).postDataJSON() as { question: string; history: { role: string; text: string }[] };
    expect(body.question).toBe('Et ses publications ?');
    expect(body.history).toHaveLength(2);
    expect(body.history[0]).toEqual({ role: 'user', text: 'Parle-moi de Solvilo' });
    expect(body.history[1].role).toBe('assistant');
    expect(body.history[1].text).toMatch(/^Solvilo est une plateforme/);
  });

  test('limite du jour atteinte : message dédié, lien vers le contact, avatar au repos', async ({ page }) => {
    await page.route('**/api/assistant', (route) =>
      route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ error: 'limit' }) }),
    );
    const { launcher, dialog } = await openPage(page, '/fr');
    await launcher.click();
    await dialog.getByRole('button', { name: 'Est-il disponible ?' }).click();
    const bubble = dialog.getByRole('log').locator('[data-who="bot"]').last();
    await expect(bubble).toContainText('Vous avez atteint la limite de questions pour aujourd');
    // Le formulaire de contact d'À propos : l'accueil n'a pas de section #contact.
    await expect(bubble.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/fr/a-propos#contact');
    await expect(dialog.locator('.yv-av')).toHaveAttribute('data-state', 'idle');
  });

  test('serveur injoignable : message d’indisponibilité', async ({ page }) => {
    await page.route('**/api/assistant', (route) => route.abort('failed'));
    const { launcher, dialog } = await openPage(page, '/en');
    await launcher.click();
    await dialog.getByRole('button', { name: 'Is he available?' }).click();
    const bubble = dialog.getByRole('log').locator('[data-who="bot"]').last();
    await expect(bubble).toContainText('The assistant cannot answer right now');
    await expect(bubble.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/en/about#contact');
  });

  test('fermer pendant la réflexion abandonne la requête, sans réponse à la réouverture', async ({ page }) => {
    let release = () => {};
    await page.route('**/api/assistant', async (route) => {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      await route.fallback().catch(() => {});
    });
    const { launcher, dialog } = await openPage(page, '/fr');
    await launcher.click();
    const failed = page.waitForEvent('requestfailed', (request) => request.url().endsWith('/api/assistant'));
    await dialog.getByRole('button', { name: 'Parle-moi de Solvilo' }).click();
    await expect(dialog.locator('.yv-av')).toHaveAttribute('data-state', 'thinking');
    await page.keyboard.press('Escape');
    await failed;
    release();
    await launcher.click();
    const log = dialog.getByRole('log');
    await expect(log.locator('[data-who="me"]')).toContainText('Parle-moi de Solvilo');
    await expect(dialog.locator('.yv-av')).toHaveAttribute('data-state', 'idle');
    await expect(log).toHaveAttribute('aria-busy', 'false');
    await page.waitForTimeout(1500);
    await expect(log.locator('[data-who="bot"]')).toHaveCount(1);
  });

  test('après défilement, le bouton « haut de page » reste au-dessus du lanceur', async ({ page }) => {
    const { launcher } = await openPage(page, '/fr');
    await page.evaluate(() => window.scrollTo(0, 900));
    const top = page.getByRole('button', { name: 'Revenir en haut de la page' });
    await expect(top).toBeVisible();
    const [topBox, launcherBox] = [await top.boundingBox(), await launcher.boundingBox()];
    expect((topBox?.y ?? 0) + (topBox?.height ?? 0)).toBeLessThanOrEqual(launcherBox?.y ?? 0);
  });

  for (const theme of ['dark', 'light'] as const) {
    test(`axe (WCAG 2.2 AA), thème ${theme === 'dark' ? 'sombre' : 'clair'} : aucune violation, panneau ouvert après une réponse`, async ({ page }) => {
      const { launcher, dialog } = await openPage(page, '/fr', theme);
      await launcher.click();
      await dialog.getByRole('button', { name: 'Ses publications' }).click();
      await expect(dialog.getByRole('log').locator('[data-who="bot"]').last()).toContainText('PFIA 2026');
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
    });
  }
});

test.describe('widget sur petit écran', () => {
  test.skip(({ isMobile }) => !isMobile, 'petit écran');

  test('lanceur rond de 56 px ; panneau plein écran, saisie visible', async ({ page }) => {
    const { launcher, dialog } = await openPage(page, '/fr');
    const box = await launcher.boundingBox();
    expect([box?.width, box?.height]).toEqual([56, 56]);
    await launcher.click();
    await expect(dialog).toBeVisible();
    // Toute la fenêtre, quelle que soit sa hauteur (Safari d'iPhone : barres comprises, 664 px sur 844).
    const { width, height } = page.viewportSize()!;
    expect(await dialog.boundingBox()).toEqual({ x: 0, y: 0, width, height });
    await expect(dialog.getByRole('textbox')).toBeInViewport();
  });

  test('clavier virtuel ouvert : le panneau se réduit à la partie visible, la saisie reste visible', async ({ page }) => {
    const { launcher, dialog } = await openPage(page, '/fr');
    await launcher.click();
    await expect(dialog).toBeVisible();
    // Le clavier réduit la partie visible de la fenêtre (visualViewport) à 500 px de haut.
    await page.evaluate(() => {
      const viewport = window.visualViewport;
      if (!viewport) return;
      Object.defineProperty(viewport, 'height', { configurable: true, get: () => 500 });
      viewport.dispatchEvent(new Event('resize'));
    });
    await expect.poll(async () => (await dialog.boundingBox())?.height).toBe(500);
    const field = await dialog.getByRole('textbox').boundingBox();
    expect((field?.y ?? 0) + (field?.height ?? 0)).toBeLessThanOrEqual(500);
  });
});
