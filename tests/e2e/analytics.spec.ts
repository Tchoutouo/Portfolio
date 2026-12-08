import { expect, test, type Page, type Route } from '@playwright/test';
import { revealed } from './support/motion';

/**
 * Mesure d'audience. Les tests tournent sans identifiant de site (playwright.config.ts) : aucun
 * script d'Umami n'est chargé, rien ne part vers stats.yvaltt.com.
 *
 * - Les liens portent leurs événements en attributs `data-umami-event` : le script d'Umami les
 *   suit lui-même, on vérifie donc les attributs.
 * - Les événements envoyés par le code passent par `window.umami.track` : un faux script les garde.
 */

type Captured = { name: string; data?: Record<string, unknown> };

async function captureEvents(page: Page): Promise<() => Promise<Captured[]>> {
  await page.addInitScript(() => {
    const events: { name: string; data?: unknown }[] = [];
    Object.assign(window, {
      __events: events,
      umami: {
        track: (name: string, data?: unknown) => {
          events.push({ name, data });
          return Promise.resolve();
        },
      },
    });
  });
  return () => page.evaluate(() => (window as unknown as { __events: Captured[] }).__events);
}

const expectEvent = async (link: ReturnType<Page['locator']>, name: string, data: Record<string, string>) => {
  await expect(link).toHaveAttribute('data-umami-event', name);
  for (const [key, value] of Object.entries(data)) await expect(link).toHaveAttribute(`data-umami-event-${key}`, value);
};

test.describe('mesure d’audience', () => {
  test('sans identifiant, aucun script Umami', async ({ page, request }) => {
    // Le HTML du serveur porte déjà les propriétés du script (préchargement, données du rendu
    // serveur) : ce contrôle ne dépend pas du moment où le navigateur insère la balise.
    const html = await (await request.get('/fr')).text();
    expect(html).not.toContain('data-website-id');
    expect(html).not.toContain('stats.yvaltt.com');

    // La balise n'est insérée qu'après l'hydratation : on attend que le réseau se calme. Une
    // requête vers Umami est bloquée et comptée, pour qu'aucun test n'envoie de visite réelle.
    const attempts: string[] = [];
    await page.route('https://stats.yvaltt.com/**', (route) => {
      attempts.push(route.request().url());
      return route.abort();
    });
    await page.goto('/fr');
    await expect(page.locator('main')).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('script[data-website-id]')).toHaveCount(0);
    expect(attempts).toEqual([]);
  });

  test('en-tête : bouton de contact et changement de langue', async ({ page, isMobile }) => {
    test.skip(isMobile, 'bouton de contact de l’en-tête : grand écran');
    await page.goto('/fr');
    await expectEvent(page.locator('header').getByRole('link', { name: 'Me contacter' }), 'contact_cta_click', { location: 'header' });
    const languages = page.getByRole('group', { name: 'Langue du site' });
    await expectEvent(languages.getByRole('link', { name: 'EN, English' }), 'lang_switch', { from: 'fr', to: 'en' });
    // La langue active n'est pas un changement.
    await expect(languages.getByRole('link', { name: 'FR, Français' })).not.toHaveAttribute('data-umami-event');
  });

  test('menu des petits écrans : bouton de contact', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'menu des petits écrans');
    await page.goto('/fr');
    await page.getByRole('button', { name: 'Menu' }).click();
    await expectEvent(page.getByRole('link', { name: 'Me contacter' }), 'contact_cta_click', { location: 'menu' });
  });

  test('liens vers les études de cas : carte, fenêtre « Détails », projet suivant', async ({ page }) => {
    await page.goto('/fr/projets');
    const card = page.locator('.yv-pgrid article').filter({ has: page.getByRole('heading', { name: 'Solvilo' }) }).first();
    await expectEvent(card.locator('a[href="/fr/projets/solvilo"]'), 'case_study_open', { slug: 'solvilo', location: 'card' });
    const details = card.getByRole('button', { name: 'Détails du projet Solvilo' }).first();
    await revealed(details);
    await details.click();
    const dialog = page.getByRole('dialog', { name: 'Solvilo' });
    await expectEvent(dialog.locator('a[href="/fr/projets/solvilo"]'), 'case_study_open', { slug: 'solvilo', location: 'dialog' });

    await page.goto('/fr/projets/solvilo');
    const next = page.locator('a.cs-next');
    const slug = (await next.getAttribute('href'))?.split('/').pop() ?? '';
    expect(slug).not.toBe('');
    await expectEvent(next, 'case_study_open', { slug, location: 'next' });
  });

  test('graphe statique (avant son chargement) : le lien de la fiche du projet', async ({ request, isMobile }) => {
    test.skip(isMobile, 'même HTML sur les deux tailles d’écran');
    const html = await (await request.get('/fr')).text();
    const tags = (html.match(/<a\b[^>]*>/g) ?? []).filter((tag) => tag.includes('data-umami-event-location="graph"'));
    expect(tags).toHaveLength(1);
    expect(tags[0]).toContain('data-umami-event="case_study_open"');
    expect(tags[0]).toContain('data-umami-event-slug="goo-ai"');
  });

  test('assistant : ouverture et questions, jamais le texte tapé', async ({ page }) => {
    const events = await captureEvents(page);
    await page.goto('/fr');
    await page.getByRole('button', { name: 'Demandez à mon assistant' }).click();
    const dialog = page.getByRole('dialog', { name: "L'assistant d'Yvan" });
    await dialog.getByRole('button', { name: 'Parle-moi de Solvilo' }).click();
    await expect(dialog.getByRole('log')).toHaveAttribute('aria-busy', 'false', { timeout: 10_000 });
    const input = dialog.getByRole('textbox', { name: 'Posez une question sur Yvan…' });
    await input.fill('Question confidentielle 4242');
    await input.press('Enter');
    await expect.poll(async () => (await events()).length).toBe(3);

    const list = await events();
    expect(list.map(({ name }) => name)).toEqual(['assistant_open', 'assistant_question', 'assistant_question']);
    expect(list[0].data).toBeUndefined();
    expect(list[1].data).toEqual({ via: 'suggestion', topic: 'solvilo' });
    expect(list[2].data).toEqual({ via: 'typed' });
    expect(JSON.stringify(list)).not.toMatch(/confidentielle|4242/);
  });

  test('formulaire : résultat de chaque envoi, jamais les valeurs saisies', async ({ page }) => {
    const events = await captureEvents(page);
    const replies: ((route: Route) => Promise<void>)[] = [
      (route) => route.fulfill({ status: 429, json: { error: 'rate' } }),
      (route) => route.fulfill({ status: 200, json: { ok: true } }),
    ];
    await page.route('**/api/contact', async (route) => {
      const reply = replies.shift();
      if (reply) await reply(route);
      else await route.abort();
    });
    await page.goto('/fr');
    const form = page.locator('#message');
    const send = form.getByRole('button', { name: 'Envoyer le message' });

    await send.click();
    await expect(form.getByRole('alert')).toBeVisible();
    await form.getByRole('textbox', { name: /^Nom/ }).fill('Ada Lovelace');
    await form.getByRole('textbox', { name: /^E-mail/ }).fill('ada@example.com');
    await form.getByRole('combobox', { name: 'Sujet' }).selectOption('dev');
    await form.getByRole('textbox', { name: /^Message/ }).fill('Un message très personnel 7777');
    await form.getByRole('checkbox', { name: /^J'accepte/ }).check();
    await send.click();
    await expect.poll(async () => (await events()).length).toBe(2);
    await send.click();
    await expect.poll(async () => (await events()).length).toBe(3);

    const list = await events();
    expect(list.map(({ name }) => name)).toEqual(['contact_form_submit', 'contact_form_submit', 'contact_form_submit']);
    expect(list.map(({ data }) => data)).toEqual([{ result: 'invalid' }, { result: 'rate' }, { result: 'sent' }]);
    expect(JSON.stringify(list)).not.toMatch(/Ada|example\.com|personnel|7777/);
  });
});
