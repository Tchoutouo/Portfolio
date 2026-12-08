import { expect, type Locator } from '@playwright/test';

/**
 * Attend que l'élément ait fini d'apparaître au défilement (src/components/ui/Reveal.tsx) : avant,
 * il est quasi transparent et remonte encore de 18 px, et une carte survolée de 4 px de plus.
 * Personne ne clique à ce moment-là ; un clic d'automate lent (Firefox chargé : jusqu'à 0,3 s entre
 * l'appui et le relâchement) relâche alors à côté d'un bouton de 42 px, et le clic se perd.
 */
export async function revealed(target: Locator): Promise<void> {
  // Défilement demandé à la page : dans WebKit, celui de Playwright n'atteint pas un élément d'une
  // section encore non rendue (content-visibility).
  await target.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await expect
    .poll(() =>
      target.evaluate((element) => {
        const reveal = element.closest('[data-rv]');
        // Sans data-motion (mouvement réduit), rien n'apparaît au défilement : tout est déjà là.
        if (!reveal || !document.documentElement.hasAttribute('data-motion')) return true;
        return reveal.hasAttribute('data-in') && reveal.getAnimations().length === 0;
      }),
    )
    .toBe(true);
}
