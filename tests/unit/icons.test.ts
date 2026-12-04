import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { content } from '@content/index';
import { ICON_NAMES } from '@/lib/icons';

const sprite = readFileSync('public/icons.svg', 'utf8');
const symbols = [...sprite.matchAll(/<symbol\b[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
const names: readonly string[] = ICON_NAMES;

/** Toutes les valeurs des champs `icon` d'un contenu (piles, compétences, services, graphe). */
function iconsUsed(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(iconsUsed);
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, item]) => (key === 'icon' && typeof item === 'string' ? [item] : iconsUsed(item)));
}

it('chaque icône citée par les contenus existe', () => {
  const used = iconsUsed(content);
  expect(used.length).toBeGreaterThan(50);
  expect([...new Set(used)].filter((icon) => !names.includes(icon))).toEqual([]);
});

it('chaque nom d’icône a son symbole dans le sprite, sans symbole orphelin', () => {
  expect([...symbols].sort()).toEqual(names.map((name) => `yv-i-${name}`).sort());
});

it('chaque couleur de logo correspond à une icône', () => {
  expect(Object.keys(content.iconColors).filter((icon) => !names.includes(icon))).toEqual([]);
});
