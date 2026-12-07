// Imports relatifs seulement : next.config.ts charge ce module, hors des alias de chemins.
import { umamiOrigin } from './analytics';

/** Tiers que la page charge vraiment, lus dans l'environnement du build (.env.production). */
export type SecurityOptions = {
  umamiWebsiteId?: string;
  umamiSrc?: string;
  turnstileSiteKey?: string;
  /** `next dev` : le rechargement à chaud a besoin d'`eval`. */
  dev?: boolean;
};

const TURNSTILE_ORIGIN = 'https://challenges.cloudflare.com';

/**
 * En-têtes de sécurité de toutes les réponses (posés par next.config.ts ; HSTS reste dans Caddy).
 *
 * La CSP garde `'unsafe-inline'` pour les scripts : Next.js écrit les données de la page dans des
 * scripts en ligne, comme le script du thème, et les nonces imposeraient le rendu dynamique de
 * chaque page, alors que le site est statique. Elle borne tout le reste : les origines des scripts
 * et des requêtes (le site, Umami et Turnstile s'ils sont configurés), les cadres
 * (`frame-ancestors 'none'` contre l'intégration dans une autre page), les plugins, `<base>` et la
 * cible des formulaires.
 */
export function securityHeaders(options: SecurityOptions): { key: string; value: string }[] {
  const umami = umamiOrigin({ websiteId: options.umamiWebsiteId, src: options.umamiSrc });
  const turnstile = Boolean(options.turnstileSiteKey?.trim());
  const sources = (...values: (string | false | null)[]) => values.filter((value): value is string => Boolean(value)).join(' ');

  const csp = [
    `default-src 'self'`,
    `script-src ${sources("'self'", "'unsafe-inline'", options.dev === true && "'unsafe-eval'", umami, turnstile && TURNSTILE_ORIGIN)}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob:`,
    `font-src 'self'`,
    `connect-src ${sources("'self'", umami)}`,
    `frame-src ${turnstile ? TURNSTILE_ORIGIN : "'none'"}`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
  ].join('; ');

  return [
    { key: 'Content-Security-Policy', value: csp },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ];
}
