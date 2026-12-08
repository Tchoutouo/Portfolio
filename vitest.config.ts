import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import compile from 'icu-minify/compile';
import { defineConfig, type Plugin } from 'vitest/config';

const dir = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/**
 * Catalogues de messages compilés comme au build (next.config.ts, `precompile`) : chaque message
 * passe par icu-minify, puis next-intl le formate avec `use-intl/format-message/format-only`.
 */
function compiledMessages(): Plugin {
  const prefix = '\0messages-compilés:';
  const compileTree = (value: unknown): unknown =>
    typeof value === 'string'
      ? compile(value)
      : Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, child]) => [key, compileTree(child)]));
  return {
    name: 'messages-compilés',
    enforce: 'pre',
    async resolveId(source, importer) {
      if (!/\/messages\/[a-z]{2}\.json$/.test(source)) return null;
      const resolved = await this.resolve(source, importer, { skipSelf: true });
      // Suffixe .js : le module n'est plus un .json, que l'extension JSON de Vite relirait.
      return resolved ? `${prefix}${resolved.id}.js` : null;
    },
    load(id) {
      if (!id.startsWith(prefix)) return null;
      const messages: unknown = JSON.parse(readFileSync(id.slice(prefix.length, -'.js'.length), 'utf8'));
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(compileTree(messages)))});`;
    },
  };
}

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
    // next-intl importe `next/navigation` sans extension : Vite doit le résoudre.
    server: { deps: { inline: ['next-intl'] } },
    projects: [
      { extends: true, test: { name: 'unitaires', include: ['tests/unit/**/*.test.ts'] } },
      {
        // La suite rejouée sur les messages tels que le site les formate : compilés au build.
        // Sauf messages.test.ts, qui lit le texte source des catalogues.
        extends: true,
        plugins: [compiledMessages()],
        resolve: { alias: [{ find: /^use-intl\/format-message$/, replacement: 'use-intl/format-message/format-only' }] },
        test: {
          name: 'messages compilés',
          include: ['tests/unit/**/*.test.ts'],
          exclude: ['tests/unit/messages.test.ts'],
          // use-intl passe par Vite : son import de `use-intl/format-message` suit l'alias ci-dessus.
          server: { deps: { inline: ['next-intl', 'use-intl'] } },
        },
      },
    ],
  },
});
