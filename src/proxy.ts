import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

// Next.js 16 : `proxy.ts` remplace `middleware.ts`. Redirige `/` selon la langue du
// navigateur et traduit les adresses localisées vers les routes internes.
export default createMiddleware(routing);

export const config = {
  matcher: '/((?!api|_next|.*\\..*).*)',
};
