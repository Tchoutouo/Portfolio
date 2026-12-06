import { describe, expect, it } from 'vitest';
import { createDailyLimiter } from '@/lib/assistant/limits';

const NOON = Date.UTC(2026, 11, 6, 12);

describe('questions par visiteur et par jour', () => {
  it('limite 3 : trois questions permises, la quatrième refusée', () => {
    const limiter = createDailyLimiter({ limit: 3 });
    expect([1, 2, 3, 4].map(() => limiter.allow(['ip:a'], NOON))).toEqual([true, true, true, false]);
  });

  it('le jour suivant (UTC), à nouveau permis', () => {
    const limiter = createDailyLimiter({ limit: 1 });
    expect(limiter.allow(['ip:a'], NOON)).toBe(true);
    expect(limiter.allow(['ip:a'], Date.UTC(2026, 11, 6, 23, 59))).toBe(false);
    expect(limiter.allow(['ip:a'], Date.UTC(2026, 11, 7, 0, 1))).toBe(true);
  });

  it('une clé épuisée bloque la question, sans compter l’autre clé', () => {
    const limiter = createDailyLimiter({ limit: 1 });
    expect(limiter.allow(['ip:a', 'v:1'], NOON)).toBe(true);
    expect(limiter.allow(['ip:a', 'v:2'], NOON)).toBe(false);
    expect(limiter.allow(['ip:b', 'v:2'], NOON)).toBe(true);
  });

  it('au-delà du nombre de clés gardées, les plus anciennes sont oubliées', () => {
    const limiter = createDailyLimiter({ limit: 1, maxKeys: 2 });
    for (const key of ['a', 'b', 'c']) limiter.allow([key], NOON);
    expect(limiter.allow(['a'], NOON)).toBe(true);
    expect(limiter.allow(['c'], NOON)).toBe(false);
  });
});
