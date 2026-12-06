import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

// Next.js 16 : `proxy.ts` remplace `middleware.ts`. Redirige `/` selon la langue du
// navigateur et traduit les adresses localisées vers les routes internes.
export default createMiddleware(routing);

// Hors du proxy : les API, les images de partage (/og/…), les fichiers de Next et tout chemin
// avec une extension (favicon.ico, sitemap.xml, robots.txt…).
export const config = {
  matcher: '/((?!api|og/|_next|.*\\..*).*)',
};
