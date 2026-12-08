import { expect, test, type Page } from '@playwright/test';
import { collectCspViolations } from './support/csp';
import { revealed } from './support/motion';
import { PAGES } from './support/site';

/**
 * En-têtes de sécurité (src/lib/security-headers.ts, posés par next.config.ts). Les tests tournent
 * sans Umami ni Turnstile : leurs origines sont vérifiées par les tests unitaires et en ligne.
 */

/** Fait défiler toute la page, écran par écran : les apparitions et le graphe se déclenchent. */
async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
  });
}

test.describe('sécurité', () => {
  test('les réponses portent les en-têtes de sécurité', async ({ request }) => {
    for (const path of ['/fr', '/en/projects', '/fr/nimporte']) {
      const headers = (await request.get(path)).headers();
      const csp = headers['content-security-policy'] ?? '';
      expect(csp, path).toContain("frame-ancestors 'none'");
      expect(csp, path).toContain("object-src 'none'");
      expect(csp, path).toContain("base-uri 'self'");
      expect(headers['x-content-type-options'], path).toBe('nosniff');
      expect(headers['x-frame-options'], path).toBe('DENY');
      expect(headers['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
      expect(headers['cross-origin-opener-policy'], path).toBe('same-origin');
    }
  });

  test('aucune violation de la CSP au fil d’un parcours complet', async ({ page }) => {
    test.setTimeout(120_000);
    const violations = await collectCspViolations(page);
    const seen: string[] = [];
    const record = async (path: string) => seen.push(...(await violations()).map((entry) => `${path} : ${entry}`));

    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.locator('main')).toBeVisible();
      await scrollThrough(page);
      await record(path);
    }
    // Contrôle dès les pages lues : une CSP trop stricte bloque aussi l'hydratation, et la suite
    // du parcours échouerait sur un délai au lieu de nommer la ressource bloquée.
    expect(seen).toEqual([]);

    // Assistant : ouverture et réponse (mode démonstration).
    await page.goto('/fr');
    await page.getByRole('button', { name: 'Demandez à mon assistant' }).click();
    const assistant = page.getByRole('dialog', { name: "L'assistant d'Yvan" });
    await assistant.getByRole('button', { name: 'Parle-moi de Solvilo' }).click();
    await expect(assistant.getByRole('log')).toHaveAttribute('aria-busy', 'false', { timeout: 10_000 });
    await record('/fr (assistant)');

    // Fenêtre « Détails » d'un projet.
    await page.goto('/fr/projets');
    const card = page.locator('.yv-pgrid article').filter({ has: page.getByRole('heading', { name: 'Solvilo' }) }).first();
    const details = card.getByRole('button', { name: 'Détails du projet Solvilo' }).first();
    await revealed(details);
    await details.click();
    await expect(page.getByRole('dialog', { name: 'Solvilo' })).toBeVisible();
    await record('/fr/projets (Détails)');

    expect(seen).toEqual([]);
  });
});
