import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** Les pages du site, dans les deux langues. */
const PAGES = [
  '/fr',
  '/en',
  '/fr/projets',
  '/en/projects',
  '/fr/projets/kg-builder',
  '/en/projects/goo-ai',
  '/fr/projets/bizen',
  '/fr/a-propos',
  '/en/about',
  '/fr/recherche',
  '/en/research',
  '/fr/blog',
  '/en/blog',
];
/** Titre de chaque page (format des maquettes : « YVALTT — … »). */
const TITLES: Record<string, string> = {
  '/fr': 'YVALTT — Yvan Tchoutouo',
  '/en': 'YVALTT — Yvan Tchoutouo',
  '/fr/projets': 'YVALTT — Projets',
  '/en/projects': 'YVALTT — Projects',
  '/fr/projets/kg-builder': 'YVALTT — KG-Builder',
  '/en/projects/goo-ai': 'YVALTT — GOO AI',
  '/fr/projets/bizen': 'YVALTT — Bizen',
  '/fr/a-propos': 'YVALTT — À propos',
  '/en/about': 'YVALTT — About',
  '/fr/recherche': 'YVALTT — Publications',
  '/en/research': 'YVALTT — Publications',
  '/fr/blog': 'YVALTT — Blog',
  '/en/blog': 'YVALTT — Blog',
};
const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
/** Emplacement d'un contenu manquant (« [à préciser] ») : aucun ne doit rester visible en production. */
const PLACEHOLDER = /\[[^\]\n]{1,80}\]/;

/** Ouvre la page dans un thème, sans animation : on contrôle l'état final des apparitions. */
async function open(page: Page, path: string, theme: 'dark' | 'light' = 'dark') {
  await page.addInitScript((value) => localStorage.setItem('yv-theme', value), theme);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const response = await page.goto(path);
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  return response;
}

async function axeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  return violations.map((v) => `${v.id} (${v.nodes.length}) : ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
}

test.describe('contrôles transverses sur grand écran', () => {
  test.skip(({ isMobile }) => isMobile, 'grands écrans');

  for (const path of PAGES) {
    for (const theme of ['dark', 'light'] as const) {
      test(`${path}, thème ${theme === 'dark' ? 'sombre' : 'clair'} : aucune violation axe (WCAG 2.2 AA)`, async ({ page }) => {
        await open(page, path, theme);
        expect(await axeViolations(page)).toEqual([]);
      });
    }

    test(`${path} : un titre qui décrit la page, et aucun emplacement de contenu visible`, async ({ page }) => {
      await open(page, path);
      await expect(page).toHaveTitle(TITLES[path] ?? '');
      const text = await page.locator('body').innerText();
      expect(text.match(PLACEHOLDER)?.[0] ?? null).toBeNull();
    });
  }
});

test.describe('contrôles transverses sur téléphone', () => {
  test.skip(({ isMobile }) => !isMobile, 'petits écrans');

  for (const path of PAGES) {
    test(`${path} : rien ne dépasse les 390 px de l'écran`, async ({ page }) => {
      await open(page, path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      // La racine coupe tout débordement (overflow-x: clip) : on cherche aussi les éléments qui
      // dépassent l'écran hors d'un conteneur qui les fait défiler ou les rogne lui-même.
      const cut = await page.evaluate(() => {
        const width = document.documentElement.clientWidth;
        const contained = (el: Element) => {
          for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
            if (getComputedStyle(p).overflowX !== 'visible') return true;
          }
          return false;
        };
        return [...document.querySelectorAll('body *')]
          .filter((el) => el.getBoundingClientRect().right > width + 1 && !contained(el))
          .map((el) => `${el.tagName.toLowerCase()}.${el.getAttribute('class') ?? ''}`)
          .slice(0, 5);
      });
      expect(cut).toEqual([]);
    });
  }
});

test.describe('page 404', () => {
  test('/fr/nimporte : 404 en français, dans le cadre du site, avec des liens vers l’accueil et les projets', async ({ page }) => {
    const response = await open(page, '/fr/nimporte');
    expect(response?.status()).toBe(404);
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page introuvable');
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toBeVisible();
    const main = page.locator('main');
    await expect(main.getByRole('link', { name: "Retour à l'accueil" })).toHaveAttribute('href', '/fr');
    await expect(page).toHaveTitle('YVALTT — Page introuvable');
    await expect(main.getByRole('link', { name: 'Voir les projets' })).toHaveAttribute('href', '/fr/projets');
  });

  test('/en/nothing : the same page, in English', async ({ page }) => {
    const response = await open(page, '/en/nothing');
    expect(response?.status()).toBe(404);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
    const main = page.locator('main');
    await expect(main.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/en');
    await expect(main.getByRole('link', { name: 'See the projects' })).toHaveAttribute('href', '/en/projects');
    await expect(page).toHaveTitle('YVALTT — Page not found');
  });

  test('un projet ou un article inconnu mène à la même page 404', async ({ page }) => {
    for (const path of ['/fr/projets/inconnu', '/fr/blog/exemple-article']) {
      const response = await open(page, path);
      expect(response?.status(), path).toBe(404);
      await expect(page.getByRole('heading', { level: 1 }), path).toHaveText('Page introuvable');
      // La page 404 du site, avec son en-tête : pas celle, sans langue, des adresses hors du site.
      await expect(page.getByRole('banner'), path).toBeVisible();
      await expect(page.locator('main').getByRole('link', { name: 'Voir les projets' }), path).toBeVisible();
    }
  });

  test('hors des deux langues (/api/nope) : 404 bilingue, avec un lien vers chaque langue', async ({ page }) => {
    const response = await page.goto('/api/nope');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page introuvable');
    await expect(page).toHaveTitle('YVALTT — Page introuvable');
    await expect(page.getByRole('link', { name: 'Accueil en français' })).toHaveAttribute('href', '/fr');
    await expect(page.getByRole('link', { name: 'English home page' })).toHaveAttribute('href', '/en');
  });
});

test.describe('page 404 sur grand écran', () => {
  test.skip(({ isMobile }) => isMobile, 'grands écrans');

  test('/fr/projets/inconnu : les liens de langue mènent aux accueils, sans requête vers un modèle de route', async ({ page }) => {
    const templated: string[] = [];
    page.on('request', (request) => {
      if (/%5B|\[/.test(request.url())) templated.push(request.url());
    });
    await open(page, '/fr/projets/inconnu');
    const switcher = page.getByRole('group', { name: 'Langue du site' });
    await expect(switcher.getByRole('link', { name: /Français/ })).toHaveAttribute('href', '/fr');
    await expect(switcher.getByRole('link', { name: /English/ })).toHaveAttribute('href', '/en');
    await page.waitForLoadState('networkidle');
    expect(templated).toEqual([]);
  });

  for (const theme of ['dark', 'light'] as const) {
    test(`/fr/nimporte, thème ${theme === 'dark' ? 'sombre' : 'clair'} : aucune violation axe`, async ({ page }) => {
      await open(page, '/fr/nimporte', theme);
      expect(await axeViolations(page)).toEqual([]);
    });
  }
});

test.describe('contenu visible quand l’application ne démarre pas', () => {
  // Le script de tête tourne (il pose data-motion), mais les fichiers JavaScript de l'application
  // n'arrivent pas : HTML resté en cache après un redéploiement, réseau coupé… Avant l'hydratation,
  // la page est dans le même état.
  test.beforeEach(async ({ page }) => {
    await page.route(/\/_next\/static\/chunks\/.*\.js(\?.*)?$/, (route) => route.abort());
  });

  test('les premières cartes de /fr/projets apparaissent', async ({ page }) => {
    await page.goto('/fr/projets');
    await expect(page.locator('html')).toHaveAttribute('data-motion', '');
    await expect(page.locator('#travaux article').first()).toHaveCSS('opacity', '1');
  });

  test('les entrées du parcours apparaissent au défilement', async ({ page }) => {
    await page.goto('/fr/a-propos');
    const last = page.locator('#parcours .yv-tlcard').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toHaveCSS('opacity', '1');
  });

  test('les compétences de l’accueil apparaissent au défilement', async ({ page }) => {
    await page.goto('/fr');
    const skill = page.locator('#competences .yv-skill').first();
    await skill.scrollIntoViewIfNeeded();
    await expect(skill).toHaveCSS('opacity', '1');
  });
});
