import { expect, test, type Page } from '@playwright/test';

const section = (page: Page) => page.locator('#relations');
const node = (page: Page, name: string) => section(page).getByRole('button', { name, exact: true });
const panel = (page: Page) => section(page).locator('[aria-live="polite"]');

async function reachGraph(page: Page) {
  await page.goto('/fr');
  await section(page).locator('[data-gbox]').scrollIntoViewIfNeeded();
  await expect(section(page)).toHaveAttribute('data-graph', 'interactive');
}

/** Centre d'un nœud, en pixels de la page. */
async function center(page: Page, name: string) {
  const box = await node(page, name).boundingBox();
  if (!box) throw new Error(`nœud introuvable : ${name}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test.describe('graphe des relations', () => {
  test.skip(({ isMobile }) => isMobile, 'sur téléphone, une liste par domaine remplace le graphe');

  test('chargé à l’approche : statique au départ, interactif une fois la section proche', async ({ page }) => {
    await page.goto('/fr');
    await expect(section(page)).toHaveAttribute('data-graph', 'static');
    // Le rendu statique montre déjà le graphe et la fiche du projet choisi d'office.
    await expect(node(page, 'Projet : GOO AI')).toHaveAttribute('aria-pressed', 'true');
    await expect(panel(page).getByRole('heading')).toHaveText('GOO AI');
    await section(page).locator('[data-gbox]').scrollIntoViewIfNeeded();
    await expect(section(page)).toHaveAttribute('data-graph', 'interactive');
  });

  test('Tab atteint un nœud ; Entrée le choisit et la fiche annonce son nom', async ({ page }) => {
    await reachGraph(page);
    await section(page).getByRole('group', { name: 'Mettre en avant un domaine' }).getByRole('button').last().focus();
    await page.keyboard.press('Tab');
    const first = node(page, 'Domaine : IA et LLM');
    await expect(first).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(first).toHaveAttribute('aria-pressed', 'true');
    await expect(panel(page).getByRole('heading')).toHaveText('IA et LLM');
    await expect(node(page, 'Projet : GOO AI')).toHaveAttribute('aria-pressed', 'false');
  });

  test('un domaine de la liste met en avant ses voisins, qui se nomment', async ({ page }) => {
    await reachGraph(page);
    const chip = section(page).getByRole('group', { name: 'Mettre en avant un domaine' }).getByRole('button', { name: 'DevOps' });
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await expect(panel(page).getByRole('heading')).toHaveText('DevOps');
    // Les technologies voisines montrent leur nom ; les autres restent des pastilles.
    await expect(node(page, 'Technologie : Docker')).toContainText('Docker');
    await expect(node(page, 'Technologie : Docker').locator('.yv-lbl')).toHaveCSS('opacity', '1');
    await expect(node(page, 'Technologie : Flutter').locator('.yv-lbl')).toHaveCSS('opacity', '0');
  });

  test('« Voir le projet » ouvre la fenêtre du projet choisi', async ({ page }) => {
    await reachGraph(page);
    const open = panel(page).getByRole('button', { name: 'Voir le projet' });
    await open.click();
    const dialog = page.getByRole('dialog', { name: 'GOO AI' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();
  });

  test('un élément de la fiche choisit son nœud ; le focus passe au titre de la fiche', async ({ page }) => {
    await reachGraph(page);
    await panel(page).getByRole('button', { name: 'IA et LLM' }).focus();
    await page.keyboard.press('Enter');
    await expect(panel(page).getByRole('heading')).toHaveText('IA et LLM');
    await expect(panel(page).getByRole('heading')).toBeFocused();
  });

  test('le focus posé dans le graphe statique survit au chargement du graphe vivant', async ({ page }) => {
    let slow = false;
    await page.route('**/_next/static/chunks/**', async (route) => {
      if (slow) await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });
    await page.goto('/fr');
    slow = true;
    const chip = section(page).getByRole('group', { name: 'Mettre en avant un domaine' }).getByRole('button', { name: 'DevOps' });
    await chip.focus();
    await expect(section(page)).toHaveAttribute('data-graph', 'static');
    await expect(section(page)).toHaveAttribute('data-graph', 'interactive', { timeout: 10_000 });
    await expect(chip).toBeFocused();
  });

  test('glisser un nœud le déplace sous le pointeur, puis le choisit', async ({ page }) => {
    await reachGraph(page);
    await page.waitForTimeout(1500); // fin de l'ouverture du réseau
    const start = await center(page, 'Projet : Solvilo');
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 120, start.y + 60, { steps: 8 });
    await expect.poll(async () => (await center(page, 'Projet : Solvilo')).x - start.x).toBeGreaterThan(90);
    await page.mouse.up();
    await expect(node(page, 'Projet : Solvilo')).toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('graphe avec moins d’animations', () => {
  test.use({ reducedMotion: 'reduce' });
  test.skip(({ isMobile }) => isMobile, 'pas de graphe sur téléphone');

  test('les nœuds restent immobiles', async ({ page }) => {
    await reachGraph(page);
    await page.waitForTimeout(1000);
    const before = await center(page, 'Projet : GOO AI');
    await page.waitForTimeout(500);
    expect(await center(page, 'Projet : GOO AI')).toEqual(before);
  });
});

test.describe('graphe sur téléphone', () => {
  test.skip(({ isMobile }) => !isMobile, 'liste réservée aux petits écrans');

  test('une liste par domaine remplace le graphe, dont le code n’est pas chargé', async ({ page }) => {
    await page.goto('/fr');
    const list = section(page).locator('.yv-show-sm');
    await list.scrollIntoViewIfNeeded();
    await expect(list.getByText('IA et LLM')).toBeVisible();
    await expect(list).toContainText('Projets : KG-Builder, Agent-DMS, GOO AI, Solvilo');
    await page.waitForTimeout(1000);
    await expect(section(page)).toHaveAttribute('data-graph', 'static');
  });
});
