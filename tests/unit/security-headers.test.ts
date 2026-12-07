import { describe, expect, test } from 'vitest';
import { securityHeaders, type SecurityOptions } from '@/lib/security-headers';

/** Identifiant de site Umami (public, déjà dans .env.production). */
const SITE_ID = 'f3e156ba-0fc2-4eb4-b758-52ab62b185e8';

const headerMap = (options: SecurityOptions = {}) =>
  Object.fromEntries(securityHeaders(options).map(({ key, value }) => [key, value]));

/** La CSP découpée en directives : { nom: [valeurs] }. */
const directives = (options: SecurityOptions = {}) =>
  Object.fromEntries(
    headerMap(options)
      ['Content-Security-Policy'].split(';')
      .map((directive) => directive.trim().split(/\s+/))
      .map(([name, ...values]) => [name, values]),
  );

describe('securityHeaders', () => {
  test('sans tiers : rien hors du site', () => {
    expect(directives()).toEqual({
      'default-src': ["'self'"],
      'script-src': ["'self'", "'unsafe-inline'"],
      'style-src': ["'self'", "'unsafe-inline'"],
      'img-src': ["'self'", 'data:', 'blob:'],
      'font-src': ["'self'"],
      'connect-src': ["'self'"],
      'frame-src': ["'none'"],
      'object-src': ["'none'"],
      'base-uri': ["'self'"],
      'form-action': ["'self'"],
      'frame-ancestors': ["'none'"],
    });
  });

  test('Umami : origine du script dans script-src et connect-src, sans chemin', () => {
    const csp = directives({ umamiWebsiteId: SITE_ID, umamiSrc: 'https://stats.yvaltt.com/script.js' });
    expect(csp['script-src']).toEqual(["'self'", "'unsafe-inline'", 'https://stats.yvaltt.com']);
    expect(csp['connect-src']).toEqual(["'self'", 'https://stats.yvaltt.com']);
  });

  test('Umami sans adresse : origine par défaut', () => {
    const csp = directives({ umamiWebsiteId: SITE_ID, umamiSrc: '' });
    expect(csp['script-src']).toContain('https://stats.yvaltt.com');
    expect(csp['connect-src']).toContain('https://stats.yvaltt.com');
  });

  test('Umami : même règle que le script (identifiant valide, adresse https)', () => {
    for (const options of [
      { umamiSrc: 'https://stats.yvaltt.com/script.js' },
      { umamiWebsiteId: 'pas-un-identifiant', umamiSrc: 'https://stats.yvaltt.com/script.js' },
      { umamiWebsiteId: SITE_ID, umamiSrc: 'http://stats.yvaltt.com/script.js' },
    ]) {
      const csp = directives(options);
      expect(csp['script-src']).toEqual(["'self'", "'unsafe-inline'"]);
      expect(csp['connect-src']).toEqual(["'self'"]);
    }
  });

  test('Turnstile : script-src et frame-src', () => {
    const csp = directives({ turnstileSiteKey: '0x4AAAAAAA' });
    expect(csp['script-src']).toEqual(["'self'", "'unsafe-inline'", 'https://challenges.cloudflare.com']);
    expect(csp['frame-src']).toEqual(['https://challenges.cloudflare.com']);
    expect(directives({ turnstileSiteKey: '  ' })['frame-src']).toEqual(["'none'"]);
  });

  test('développement : unsafe-eval, seulement là', () => {
    expect(directives({ dev: true })['script-src']).toEqual(["'self'", "'unsafe-inline'", "'unsafe-eval'"]);
    expect(directives({ dev: false })['script-src']).not.toContain("'unsafe-eval'");
  });

  test('autres en-têtes', () => {
    const others = headerMap();
    delete others['Content-Security-Policy'];
    expect(others).toEqual({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
      'Cross-Origin-Opener-Policy': 'same-origin',
    });
  });
});
