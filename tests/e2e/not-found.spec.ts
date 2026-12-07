import { expect, test } from '@playwright/test';

// Page 404 : rendue au serveur dans le cadre du site (en-tête, pied de page), lisible sans
// JavaScript ; hors des deux langues, la 404 bilingue. Le graphe, lui, survit à un module absent.

const TITLE = { fr: 'Page introuvable', en: 'Page not found' } as const;
const PROJECTS = { fr: 'Projets', en: 'Projects' } as const;
const UNKNOWN = [
  { path: '/fr/nimporte', locale: 'fr' },
  { path: '/en/nowhere', locale: 'en' },
  { path: '/fr/projets/inconnu', locale: 'fr' },
  { path: '/en/blog/nope', locale: 'en' },
] as const;

test.describe('404 : rendue au serveur, lisible sans JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const { path, locale } of UNKNOWN) {
    test(path, async ({ page, request }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(404);
      const html = await response.text();
      // Le HTML lui-même, pas la charge utile du rendu client (chaînes JSON dans des <script>).
      expect(html).toMatch(new RegExp(`<html[^>]* lang="${locale}"`));
      expect(html).toContain(`<title>YVALTT — ${TITLE[locale]}</title>`);
      expect(html).toMatch(new RegExp(`<h1[^>]*>${TITLE[locale]}</h1>`));
      const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? '';
      expect(header).toContain(`>${PROJECTS[locale]}</a>`);

      expect((await page.goto(path))?.status()).toBe(404);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITLE[locale]);
      await expect(page.getByRole('banner')).toBeVisible();
      await expect(page.getByRole('contentinfo')).toBeVisible();
    });
  }
});

test.describe('404 hors langue', () => {
  for (const path of ['/api/nope', '/foo.php']) {
    test(`${path} : 404 bilingue, dans le HTML`, async ({ request }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(404);
      expect(await response.text()).toMatch(/<h1[^>]*>Page introuvable<\/h1>/);
    });
  }
});

test.describe('graphe', () => {
  test.skip(({ isMobile }) => isMobile, 'sur téléphone, le graphe vivant ne se charge jamais');

  test('un module qui ne charge pas laisse le graphe statique, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/fr');
    await page.waitForLoadState('networkidle');
    let aborted = 0;
    await page.route('**/_next/static/chunks/**', (route) => {
      aborted += 1;
      return route.abort();
    });
    const section = page.locator('#relations');
    await section.locator('[data-gbox]').scrollIntoViewIfNeeded();
    // Le graphe vivant a bien été demandé, et refusé.
    await expect.poll(() => aborted).toBeGreaterThan(0);
    await page.waitForTimeout(500);
    expect(errors).toEqual([]);
    await expect(section).toHaveAttribute('data-graph', 'static');
    await expect(section.getByRole('button', { name: 'Projet : GOO AI', exact: true })).toBeVisible();
    await expect(section.locator('[aria-live="polite"]').getByRole('heading')).toHaveText('GOO AI');
  });
});
