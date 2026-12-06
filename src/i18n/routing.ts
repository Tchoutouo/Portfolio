import { defineRouting } from 'next-intl/routing';

// Adresses d'IMPLEMENTATION.md §4. Les chemins internes (les clés) sont ceux du français.
export const routing = defineRouting({
  locales: ['fr', 'en'],
  defaultLocale: 'fr',
  localePrefix: 'always',
  localeCookie: { name: 'NEXT_LOCALE', maxAge: 60 * 60 * 24 * 365 },
  // Les hreflang sont déclarés dans le HTML de chaque page (src/lib/seo/metadata.ts), qui sait
  // qu'un article peut n'exister que dans une langue ; pas d'en-tête Link en double.
  alternateLinks: false,
  pathnames: {
    '/': '/',
    '/projets': { fr: '/projets', en: '/projects' },
    '/projets/[slug]': { fr: '/projets/[slug]', en: '/projects/[slug]' },
    '/recherche': { fr: '/recherche', en: '/research' },
    '/blog': '/blog',
    '/blog/[slug]': '/blog/[slug]',
    '/a-propos': { fr: '/a-propos', en: '/about' },
  },
});

export type Locale = (typeof routing.locales)[number];
export type AppPathname = keyof typeof routing.pathnames;
