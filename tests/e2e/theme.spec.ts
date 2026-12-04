import { expect, test } from '@playwright/test';

test.describe('thème', () => {
  test('sombre par défaut dans le HTML servi, appliqué en tête de page', async ({ request }) => {
    const html = await (await request.get('/fr')).text();
    expect(html).toMatch(/<html[^>]*data-theme="dark"/);
    // Le script d'initialisation est dans <head>, avant le contenu : pas de flash.
    const head = html.slice(0, html.indexOf('</head>'));
    expect(head).toContain('yv-theme');
  });

  test('le choix du thème clair est mémorisé', async ({ page, request }) => {
    await page.goto('/fr');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: 'Activer le thème clair' }).click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(page.getByRole('button', { name: 'Activer le thème sombre' })).toBeVisible();
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'light');
    // Le serveur sert toujours « dark » : c'est le script qui applique le choix.
    expect(await (await request.get('/fr')).text()).toMatch(/<html[^>]*data-theme="dark"/);
  });
});
