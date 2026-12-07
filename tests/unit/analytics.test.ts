import { afterEach, describe, expect, it, vi } from 'vitest';
import { eventAttributes, track, UMAMI_DEFAULT_SRC, umamiOrigin, umamiScript } from '@/lib/analytics';

const ID = '0b5f6a51-2c1e-4d0a-9f3e-6a7b8c9d0e1f';
const SITE = 'https://yvaltt.com';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('script Umami', () => {
  it('absent sans identifiant valable', () => {
    expect(umamiScript({ siteUrl: SITE })).toBeNull();
    expect(umamiScript({ websiteId: '', siteUrl: SITE })).toBeNull();
    expect(umamiScript({ websiteId: 'pas-un-uuid', siteUrl: SITE })).toBeNull();
  });

  it('avec un identifiant : adresse par défaut, limité au domaine du site', () => {
    expect(umamiScript({ websiteId: ID, siteUrl: SITE })).toEqual({ src: UMAMI_DEFAULT_SRC, websiteId: ID, domains: 'yvaltt.com' });
    expect(umamiScript({ websiteId: ID, src: '', siteUrl: SITE })?.src).toBe(UMAMI_DEFAULT_SRC);
  });

  it('garde une adresse https donnée, refuse les autres', () => {
    expect(umamiScript({ websiteId: ID, src: 'https://stats.example.org/s.js', siteUrl: SITE })?.src).toBe('https://stats.example.org/s.js');
    expect(umamiScript({ websiteId: ID, src: 'http://stats.yvaltt.com/script.js', siteUrl: SITE })).toBeNull();
    expect(umamiScript({ websiteId: ID, src: 'javascript:alert(1)', siteUrl: SITE })).toBeNull();
  });
});

describe('événements envoyés par le code', () => {
  it('transmet le nom et les données au script Umami', () => {
    const umami = { track: vi.fn() };
    vi.stubGlobal('window', { umami });
    track('lang_switch', { from: 'fr', to: 'en' });
    track('assistant_open');
    expect(umami.track).toHaveBeenNthCalledWith(1, 'lang_switch', { from: 'fr', to: 'en' });
    expect(umami.track).toHaveBeenNthCalledWith(2, 'assistant_open', undefined);
  });

  it('sans navigateur ni script (bloqué, pas encore chargé) : ne fait rien', () => {
    expect(() => track('assistant_open')).not.toThrow();
    vi.stubGlobal('window', {});
    expect(() => track('assistant_open')).not.toThrow();
  });

  it('une erreur du script ne remonte jamais au site', async () => {
    vi.stubGlobal('window', {
      umami: {
        track: () => {
          throw new Error('panne');
        },
      },
    });
    expect(() => track('assistant_open')).not.toThrow();

    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      vi.stubGlobal('window', { umami: { track: () => Promise.reject(new Error('réseau')) } });
      track('assistant_open');
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
    }
  });
});

describe('événements portés par les liens', () => {
  it('nom et données en attributs data-umami-event', () => {
    expect(eventAttributes('case_study_open', { slug: 'solvilo', location: 'card' })).toEqual({
      'data-umami-event': 'case_study_open',
      'data-umami-event-slug': 'solvilo',
      'data-umami-event-location': 'card',
    });
    expect(eventAttributes('assistant_open')).toEqual({ 'data-umami-event': 'assistant_open' });
  });
});

describe('origine du script Umami (CSP)', () => {
  it('suit la règle du script : origine seule, par défaut celle de stats.yvaltt.com', () => {
    expect(umamiOrigin({ websiteId: ID, src: 'https://stats.example.org/u/script.js' })).toBe('https://stats.example.org');
    expect(umamiOrigin({ websiteId: ID })).toBe(new URL(UMAMI_DEFAULT_SRC).origin);
  });

  it('absente quand le script l’est', () => {
    expect(umamiOrigin({})).toBeNull();
    expect(umamiOrigin({ websiteId: 'pas-un-identifiant' })).toBeNull();
    expect(umamiOrigin({ websiteId: ID, src: 'http://stats.yvaltt.com/script.js' })).toBeNull();
    expect(umamiOrigin({ websiteId: ID, src: 'pas une adresse' })).toBeNull();
  });
});
