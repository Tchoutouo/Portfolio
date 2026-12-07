import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { securityHeaders } from './src/lib/security-headers';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  // Image autonome pour le conteneur Docker du VPS.
  output: 'standalone',
  // 404 des adresses sans route, rendue au serveur dans la langue de l'adresse
  // (app/global-not-found.tsx) : la mise en page racine est sous [locale].
  experimental: { globalNotFound: true },
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  // En-têtes de sécurité de toutes les réponses. Calculés au build : la CSP autorise Umami et
  // Turnstile seulement s'ils sont configurés (.env.production) ; un changement demande un build.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders({
          umamiWebsiteId: process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID,
          umamiSrc: process.env.NEXT_PUBLIC_UMAMI_SRC,
          turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
          dev: process.env.NODE_ENV === 'development',
        }),
      },
    ];
  },
};

export default withNextIntl(nextConfig);
