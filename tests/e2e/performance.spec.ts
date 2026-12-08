import { createServer, request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test, type Page } from '@playwright/test';
import fr from '../../messages/fr.json';

/**
 * Chargement (spec § 2 et § 5.10 : Lighthouse ≥ 0,95 sur cinq pages). Les scores eux-mêmes sont
 * vérifiés par `npm run lighthouse` ; on fixe ici les causes, invisibles à l'écran, de ses mesures.
 */

/** Instants des candidats au plus grand contenu affiché (LCP) et du premier rendu (FCP). */
async function paints(page: Page, path: string, settle: number): Promise<{ lcp: number[]; fcp: number }> {
  await page.addInitScript(() => {
    const store = window as unknown as { __lcp: number[] };
    store.__lcp = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) store.__lcp.push(entry.startTime);
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  });
  await page.goto(path);
  await page.waitForTimeout(settle);
  return page.evaluate(() => ({
    lcp: (window as unknown as { __lcp: number[] }).__lcp,
    fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? Number.NaN,
  }));
}

/**
 * Relais vers le site qui suspend l'envoi du HTML de chaque page juste avant `marker` (cherché
 * après `<main`), le temps de `pause` ms : le cas d'un réseau qui marque un temps au mauvais moment.
 */
async function stallingProxy(target: string, marker: string, pause: number) {
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', target);
    const upstream = request(url, { method: req.method, headers: { ...req.headers, host: url.host, 'accept-encoding': 'identity' } }, (answer) => {
      res.writeHead(answer.statusCode ?? 502, answer.headers);
      if (!(answer.headers['content-type'] ?? '').includes('text/html')) return void answer.pipe(res);
      const chunks: Buffer[] = [];
      answer.on('data', (chunk: Buffer) => chunks.push(chunk));
      answer.on('end', () => {
        const html = Buffer.concat(chunks);
        const at = html.indexOf(marker, html.indexOf('<main'));
        if (at < 0) return void res.end(html);
        res.write(html.subarray(0, at));
        setTimeout(() => res.end(html.subarray(at)), pause);
      });
    });
    req.pipe(upstream);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

/** Les scripts reçus par la page, au fil de l'eau. */
function scriptsOf(page: Page): Promise<string>[] {
  const bodies: Promise<string>[] = [];
  page.on('response', (response) => {
    if (response.request().resourceType() === 'script') bodies.push(response.text().catch(() => ''));
  });
  return bodies;
}

/** Une chaîne propre à Zod, que la minification garde (nom passé à `$constructor`). */
const ZOD = '$ZodString';
/** Une erreur de l'analyseur de messages ICU (intl-messageformat), gardée telle quelle par la minification. */
const ICU_PARSER = 'EXPECT_ARGUMENT_CLOSING_BRACE';

test.describe('chargement', () => {
  test('accueil : le plus grand contenu est compté au premier rendu, pas au halo d’un chiffre (LCP)', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'API LCP de Chromium');
    // Le halo de « +15 » démarre à 2 s et redessine le chiffre : s'il est le dernier candidat,
    // le LCP attend ce halo. Le texte d'accroche, en fondu, doit compter dès le premier rendu.
    const { lcp, fcp } = await paints(page, '/fr', 3000);
    expect(lcp.length).toBeGreaterThan(0);
    expect(lcp.at(-1)! - fcp).toBeLessThan(500);
  });

  test('accueil : le premier rendu attend le texte d’accroche, même si le HTML s’interrompt juste avant (LCP = FCP)', async ({ page, browserName, baseURL }) => {
    test.skip(browserName !== 'chromium', 'API LCP de Chromium');
    // Un premier rendu sans l'accroche met le LCP plus tard que le FCP : Lighthouse le recalcule
    // alors après le chargement des scripts (3,3 s au lieu de 1,1 s).
    const proxy = await stallingProxy(baseURL!, fr.home.heroP.slice(0, 24), 400);
    try {
      const { lcp, fcp } = await paints(page, `${proxy.origin}/fr`, 1500);
      expect(lcp.length).toBeGreaterThan(0);
      expect(lcp.at(-1)).toBe(fcp);
    } finally {
      await proxy.close();
    }
  });

  test('Projets : la couverture de la première carte part tout de suite, en priorité haute', async ({ page }) => {
    await page.goto('/fr/projets');
    const first = page.locator('.yv-pcard').first().locator('img');
    await expect(first).toHaveAttribute('fetchpriority', 'high');
    await expect(first).not.toHaveAttribute('loading', 'lazy');
    // Les captures des cartes suivantes attendent le défilement.
    await expect(page.locator('.yv-pcard:not(:first-child) img').first()).toHaveAttribute('loading', 'lazy');
  });

  test('Projets : la capture de la première carte compte dans le LCP sans attendre son apparition au défilement', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'API LCP de Chromium');
    // Apparition retenue : un observateur qui ne répond jamais laisse les cartes à leur état de
    // départ. Peinte à opacité nulle, la capture est exclue du LCP jusqu'à son apparition (qui
    // attend la fin du HTML) ; à 0,001, elle compte dès qu'elle est peinte.
    await page.addInitScript(() => {
      class Silent {
        observe() {}
        unobserve() {}
        disconnect() {}
        takeRecords() {
          return [];
        }
      }
      Object.defineProperty(window, 'IntersectionObserver', { value: Silent, configurable: true, writable: true });
      const store = window as unknown as { __cards: string[] };
      store.__cards = [];
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const card = (entry as LargestContentfulPaint).element?.closest('[data-card]')?.getAttribute('data-card');
          if (card) store.__cards.push(card);
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await page.goto('/fr/projets');
    await expect(page.locator('html')).toHaveAttribute('data-motion', '');
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => (window as unknown as { __cards: string[] }).__cards)).toContain('kagoo-os');
  });

  test('étude de cas : la couverture est préchargée en priorité haute', async ({ page }) => {
    await page.goto('/fr/projets/solvilo');
    await expect(page.locator('.cs-cover img')).toHaveAttribute('fetchpriority', 'high');
    await expect(page.locator('head link[rel="preload"][as="image"]')).toHaveAttribute('fetchpriority', 'high');
  });

  // Sections loin sous l'écran au chargement, aux deux tailles de test. Compétences n'y est pas :
  // le navigateur rend d'avance ce qui est à moins d'un écran et demi de la vue.
  for (const [path, ids] of [
    ['/fr', ['relations', 'services', 'travailler']],
    ['/fr/a-propos', ['formations', 'contact']],
  ] as const) {
    test(`${path} : les sections du bas ne sont rendues qu’à l’approche de l’écran`, async ({ page }) => {
      await page.goto(path);
      const rendered = (id: string) =>
        page.locator(`#${id} h2`).first().evaluate((title) => title.checkVisibility({ contentVisibilityAuto: true }));
      // Loin de l'écran au chargement : ni style, ni mise en page, ni rendu (content-visibility: auto).
      for (const id of ids) expect(await rendered(id), `#${id} au chargement`).toBe(false);
      // À son approche, la section est rendue comme les autres. Défilement demandé à la page, comme
      // une ancre : dans WebKit, scrollIntoViewIfNeeded de Playwright ne défile pas vers une section
      // encore non rendue.
      const last = ids[ids.length - 1];
      await page.locator(`#${last}`).evaluate((section) => section.scrollIntoView({ block: 'start' }));
      await expect.poll(() => rendered(last), `#${last} à l'écran`).toBe(true);
    });
  }

  test('accueil : ni analyseur ICU ni données de langue (Intl) au chargement', async ({ page }) => {
    // Le premier objet Intl de la page charge les données de langue (≈ 15 ms) : résolution de langue
    // d'IntlMessageFormat pour un message à variables, ou format d'heure de l'horloge de Hanoï.
    // Les messages arrivent compilés (next.config.ts) et l'horloge compte en UTC+7.
    await page.addInitScript(() => {
      const store = window as unknown as { __intl: string[] };
      store.__intl = [];
      const watch = (owner: object, key: string, label: string) => {
        const slot = owner as Record<string, (...args: unknown[]) => unknown>;
        slot[key] = new Proxy(slot[key], {
          apply: (target, self, args) => (store.__intl.push(label), Reflect.apply(target, self, args)),
          construct: (target, args, next) => (store.__intl.push(label), Reflect.construct(target, args, next)),
        });
      };
      for (const name of ['DateTimeFormat', 'NumberFormat', 'PluralRules', 'Collator', 'ListFormat', 'RelativeTimeFormat', 'Segmenter', 'DisplayNames'] as const) {
        watch(Intl[name], 'supportedLocalesOf', `Intl.${name}.supportedLocalesOf`);
        watch(Intl, name, `Intl.${name}`);
      }
      for (const key of ['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString']) watch(Date.prototype, key, `Date.${key}`);
      watch(Number.prototype, 'toLocaleString', 'Number.toLocaleString');
      watch(String.prototype, 'localeCompare', 'String.localeCompare');
    });
    const scripts = scriptsOf(page);
    await page.goto('/fr', { waitUntil: 'networkidle' });
    const atLoad = await Promise.all(scripts);
    expect(atLoad.filter((body) => body.includes(ICU_PARSER)).length, 'scripts contenant l’analyseur ICU').toBe(0);
    expect(await page.evaluate(() => (window as unknown as { __intl: string[] }).__intl), 'appels Intl au chargement').toEqual([]);
  });

  test('accueil : chaque script du démarrage demande à V8 sa compilation complète, hors du fil principal', async ({ page }) => {
    // Sans l'indication, V8 compile chaque module à son premier appel, sur le fil principal
    // (≈ 25 ms de la tâche de démarrage) ; avec elle, pendant le téléchargement (scripts/compile-hints.mjs).
    const scripts: Promise<[string, string]>[] = [];
    page.on('response', (response) => {
      if (response.request().resourceType() === 'script') scripts.push(response.text().then((body) => [response.url(), body]));
    });
    await page.goto('/fr', { waitUntil: 'networkidle' });
    const loaded = await Promise.all(scripts);
    expect(loaded.length).toBeGreaterThan(0);
    expect(loaded.filter(([, body]) => !body.startsWith('//# allFunctionsCalledOnLoad\n')).map(([url]) => url), 'scripts sans indication').toEqual([]);
  });

  test('accueil : la validation du formulaire (Zod) n’arrive qu’au premier usage du formulaire', async ({ page }) => {
    const scripts = scriptsOf(page);
    await page.goto('/fr', { waitUntil: 'networkidle' });
    const atLoad = await Promise.all(scripts);
    expect(atLoad.filter((body) => body.includes(ZOD)).length, 'scripts contenant Zod au chargement').toBe(0);

    // Dès qu'un champ a le focus, elle se charge : le premier envoi ne l'attend pas.
    await page.locator('#message').getByRole('textbox', { name: /^Nom/ }).focus();
    await expect.poll(async () => (await Promise.all(scripts)).some((body) => body.includes(ZOD))).toBe(true);
  });
});
