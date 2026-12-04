import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const dir = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\//, replacement: dir('./src/') },
      { find: /^@content\//, replacement: dir('./content/') },
      // Sous Vitest, `server-only` lèverait une erreur : le build Next garde la vraie garde.
      { find: /^server-only$/, replacement: dir('./tests/support/empty.ts') },
    ],
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
    // next-intl importe `next/navigation` sans extension : Vite doit le résoudre.
    server: { deps: { inline: ['next-intl'] } },
  },
});
