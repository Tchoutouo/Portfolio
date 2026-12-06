// Icônes tirées du logo (src/app/icon.svg) et versionnées à côté de lui :
// - favicon.ico (16, 32 et 48 px), que navigateurs et robots demandent à la racine ;
// - apple-icon.png (180 px), pour l'écran d'accueil d'iOS, à coins carrés : iOS les arrondit.
// À relancer (npm run icons) quand le logo change.
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { icoFromPngs } from './ico';

const APP = new URL('../src/app/', import.meta.url);
/** Côté du viewBox du logo. */
const LOGO_SIDE = 64;
const FAVICON_SIZES = [16, 32, 48];
const APPLE_SIZE = 180;

/** Le SVG rendu directement à la taille voulue (densité ajustée) : ni agrandi ni flou. */
function render(svg: string, size: number): Promise<Buffer> {
  return sharp(Buffer.from(svg), { density: (72 * size) / LOGO_SIDE })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();
}

const logo = await readFile(new URL('icon.svg', APP), 'utf8');
const square = logo.replace('rx="14"', 'rx="0"');
if (square === logo) throw new Error('icon.svg : le coin arrondi rx="14" est introuvable');

const favicon = icoFromPngs(await Promise.all(FAVICON_SIZES.map(async (size) => ({ size, png: await render(logo, size) }))));
const apple = await render(square, APPLE_SIZE);
await writeFile(new URL('favicon.ico', APP), favicon);
await writeFile(new URL('apple-icon.png', APP), apple);
console.log(`src/app/favicon.ico (${FAVICON_SIZES.join(', ')} px, ${favicon.length} o) et apple-icon.png (${APPLE_SIZE} px, ${apple.length} o)`);
