import type { Page } from '@playwright/test';

/**
 * Relève les violations de la politique de sécurité du contenu (CSP) signalées par le navigateur,
 * dès le début de chaque document : « <directive> <ressource bloquée> ».
 */
export async function collectCspViolations(page: Page): Promise<() => Promise<string[]>> {
  await page.addInitScript(() => {
    const violations: string[] = [];
    Object.assign(window, { __cspViolations: violations });
    document.addEventListener('securitypolicyviolation', (event) => {
      violations.push(`${event.effectiveDirective} ${event.blockedURI}`);
    });
  });
  return () => page.evaluate(() => (window as unknown as { __cspViolations: string[] }).__cspViolations);
}
