import { expect, test, type Page, type Route } from '@playwright/test';

const MAIL = 'yvantchoutouo13@gmail.com';
const message = 'Bonjour, je cherche quelqu’un pour un agent IA.';

const form = (page: Page) => page.locator('#message');
const field = (page: Page, name: RegExp) => form(page).getByRole('textbox', { name });
const send = (page: Page) => form(page).getByRole('button', { name: 'Envoyer le message' }).click();

async function fillValid(page: Page) {
  await field(page, /^Nom/).fill('Ada Lovelace');
  await field(page, /^E-mail/).fill('ada@example.com');
  await form(page).getByRole('combobox', { name: 'Sujet' }).selectOption('dev');
  await field(page, /^Message/).fill(message);
  await form(page).getByRole('checkbox', { name: /^J'accepte/ }).check();
}

/** Simule /api/contact (le plan suivant l'écrit) ; garde le corps reçu. */
async function answer(page: Page, reply: (route: Route) => Promise<void>) {
  const bodies: unknown[] = [];
  await page.route('**/api/contact', async (route) => {
    bodies.push(route.request().postDataJSON());
    await reply(route);
  });
  return bodies;
}

test.describe('formulaire de contact', () => {
  test('un envoi vide : résumé des erreurs, qui reçoit le focus et cite les 4 champs', async ({ page }) => {
    await page.goto('/fr');
    await send(page);
    const summary = form(page).getByRole('alert');
    await expect(summary).toHaveText("Vérifiez 4 champs : le nom, l'e-mail, le message, le consentement.");
    await expect(summary).toBeFocused();
    const name = field(page, /^Nom/);
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(name).toHaveAccessibleDescription('Indiquez votre nom.');
    // Corriger un champ retire son erreur.
    await name.fill('Ada');
    await expect(name).toHaveAttribute('aria-invalid', 'false');
    await expect(summary).toHaveText("Vérifiez 3 champs : l'e-mail, le message, le consentement.");
  });

  test('la mention légale donne l’adresse où exercer ses droits', async ({ page }) => {
    await page.goto('/fr');
    await expect(form(page).getByRole('checkbox', { name: /^J'accepte/ })).toHaveAccessibleDescription(
      /Droits RGPD : yvantchoutouo13@gmail\.com · CNIL\.$/,
    );
  });

  test('le compteur suit la longueur du message', async ({ page }) => {
    await page.goto('/fr');
    await field(page, /^Message/).fill('Bonjour');
    await expect(form(page).getByText('7/500')).toBeVisible();
  });

  test('réponse 200 : « Message envoyé », le focus et le corps envoyé', async ({ page }) => {
    const bodies = await answer(page, (route) => route.fulfill({ status: 200, json: { ok: true } }));
    await page.goto('/fr');
    await fillValid(page);
    await send(page);
    await expect(form(page).getByRole('heading', { name: 'Message envoyé' })).toBeVisible();
    await expect(form(page)).toContainText(
      'Merci Ada Lovelace. Votre message (une mission de développement logiciel) est bien parti ; la réponse arrivera à ada@example.com.',
    );
    await expect(form(page).getByRole('status')).toBeFocused();
    expect(bodies).toEqual([
      { name: 'Ada Lovelace', mail: 'ada@example.com', subj: 'dev', msg: message, ok: true, locale: 'fr' },
    ]);
    // « Envoyer un autre message » rouvre un formulaire vide.
    await form(page).getByRole('button', { name: 'Envoyer un autre message' }).click();
    await expect(field(page, /^Nom/)).toHaveValue('');
    await expect(form(page).getByRole('checkbox', { name: /^J'accepte/ })).not.toBeChecked();
  });

  test('réponse 503 : propose d’écrire directement à l’adresse du profil', async ({ page }) => {
    await answer(page, (route) => route.fulfill({ status: 503, json: { error: 'unavailable' } }));
    await page.goto('/fr');
    await fillValid(page);
    await send(page);
    const link = form(page).getByRole('link', { name: MAIL });
    await expect(link).toHaveAttribute('href', `mailto:${MAIL}`);
    await expect(form(page).getByRole('alert')).toBeFocused();
    // Le message saisi reste là, pour être copié.
    await expect(field(page, /^Message/)).toHaveValue(message);
  });

  test('réponse qui n’est pas du JSON : même invitation', async ({ page }) => {
    await answer(page, (route) => route.fulfill({ status: 404, contentType: 'text/html', body: '<!doctype html><p>404</p>' }));
    await page.goto('/fr');
    await fillValid(page);
    await send(page);
    await expect(form(page).getByRole('link', { name: MAIL })).toHaveAttribute('href', `mailto:${MAIL}`);
  });

  test('réponse 429 : message de limite', async ({ page }) => {
    await answer(page, (route) => route.fulfill({ status: 429, json: { error: 'rate' } }));
    await page.goto('/fr');
    await fillValid(page);
    await send(page);
    await expect(form(page).getByRole('alert')).toContainText('plusieurs messages en peu de temps');
  });

  test('réponse 400 : les erreurs du serveur s’affichent par champ', async ({ page }) => {
    await answer(page, (route) =>
      route.fulfill({ status: 400, json: { errors: { mail: 'errMail', pirate: 'errName' } } }),
    );
    await page.goto('/fr');
    await fillValid(page);
    await send(page);
    await expect(form(page).getByRole('alert')).toHaveText("Vérifiez 1 champ : l'e-mail.");
    await expect(field(page, /^E-mail/)).toHaveAttribute('aria-invalid', 'true');
  });

  test('réponse 400 sans champ reconnu : invitation à écrire directement', async ({ page }) => {
    await answer(page, (route) => route.fulfill({ status: 400, json: { errors: {} } }));
    await page.goto('/fr');
    await fillValid(page);
    await send(page);
    await expect(form(page).getByRole('link', { name: MAIL })).toHaveAttribute('href', `mailto:${MAIL}`);
  });

  test('en anglais, le corps porte la langue de la page', async ({ page }) => {
    const bodies = await answer(page, (route) => route.fulfill({ status: 200, json: { ok: true } }));
    await page.goto('/en');
    const en = form(page);
    await en.getByRole('textbox', { name: /^Name/ }).fill('Ada');
    await en.getByRole('textbox', { name: /^Email/ }).fill('ada@example.com');
    await en.getByRole('textbox', { name: /^Message/ }).fill(message);
    await en.getByRole('checkbox', { name: /^I agree/ }).check();
    await en.getByRole('button', { name: 'Send message' }).click();
    await expect(en.getByRole('heading', { name: 'Message sent' })).toBeVisible();
    expect(bodies).toEqual([{ name: 'Ada', mail: 'ada@example.com', subj: '', msg: message, ok: true, locale: 'en' }]);
  });
});

test.describe('coordonnées', () => {
  test('« Copier » copie l’adresse et l’annonce', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/fr');
    await page.getByRole('button', { name: `Copier ${MAIL}` }).click();
    await expect(page.locator('#travailler').getByRole('status')).toHaveText('Copié dans le presse-papiers.');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(MAIL);
  });

  test('les deux téléphones se copient aussi', async ({ page }) => {
    await page.goto('/fr');
    await expect(page.getByRole('button', { name: 'Copier +84 858 754 003' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Copier +237 655 447 247' })).toBeVisible();
  });

  test('l’horloge donne l’heure de Hanoï, sans écart d’hydratation', async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (entry) => {
      if (entry.type() === 'error' && /hydrat|did not match/i.test(entry.text())) problems.push(entry.text());
    });
    // 3 h 04 UTC = 10 h 04 à Hanoï (UTC+7).
    await page.clock.setFixedTime(new Date('2026-12-05T03:04:00Z'));
    await page.goto('/fr', { waitUntil: 'load' });
    await expect(page.locator('#travailler time')).toHaveText('10:04');
    expect(problems).toEqual([]);
  });
});
