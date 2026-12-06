import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import type { ReactElement } from 'react';

/** Format Open Graph : 1200 × 630, le rapport attendu par LinkedIn, WhatsApp et X. */
export const OG_SIZE = { width: 1200, height: 630 } as const;

/**
 * Polices des images, en WOFF latin (ImageResponse ne lit ni le WOFF2 ni les polices variables
 * de next/font). Le jeu latin couvre les accents français, « » et l'espace fine insécable.
 */
const FONT_FILES = [
  { name: 'Inter', weight: 400, file: '@fontsource/inter/files/inter-latin-400-normal.woff' },
  { name: 'Inter', weight: 600, file: '@fontsource/inter/files/inter-latin-600-normal.woff' },
  { name: 'Space Grotesk', weight: 700, file: '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff' },
] as const;

type Font = { name: string; data: Buffer; weight: 400 | 600 | 700; style: 'normal' };

let fonts: Promise<Font[]> | null = null;

/**
 * Lues à la première image, une seule fois. Les images sont précalculées au build (paquets de
 * développement présents) ; le serveur de production ne relit jamais ces fichiers.
 */
function loadFonts(): Promise<Font[]> {
  fonts ??= Promise.all(
    FONT_FILES.map(async ({ name, weight, file }) => ({
      name,
      weight,
      style: 'normal' as const,
      data: await readFile(path.join(process.cwd(), 'node_modules', file)),
    })),
  );
  return fonts;
}

export async function renderOgImage(element: ReactElement): Promise<ImageResponse> {
  return new ImageResponse(element, { ...OG_SIZE, fonts: await loadFonts() });
}
