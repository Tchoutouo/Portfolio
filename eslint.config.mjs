import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Zod passe par src/lib/zod.ts, qui coupe sa compilation à la volée (CSP sans 'unsafe-eval').
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/lib/zod.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: [{ name: 'zod', message: "Importer z depuis '@/lib/zod' (CSP sans 'unsafe-eval')." }] },
      ],
    },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'docs/**',
    'playwright-report/**',
    'test-results/**',
    '.superpowers/**',
  ]),
]);
