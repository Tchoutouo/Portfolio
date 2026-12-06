import { describe, expect, it } from 'vitest';
import { cosine, topK } from '@/lib/assistant/search';

describe('similarité cosinus', () => {
  it('même direction 1, orthogonaux 0, opposés -1, quelle que soit la longueur', () => {
    expect(cosine([1, 0], [1, 0])).toBeCloseTo(1);
    expect(cosine([1, 0], [0, 1])).toBeCloseTo(0);
    expect(cosine([1, 2], [-1, -2])).toBeCloseTo(-1);
    expect(cosine([3, 4], [6, 8])).toBeCloseTo(1);
  });

  it('un vecteur nul donne 0, pas NaN', () => {
    expect(cosine([0, 0], [1, 0])).toBe(0);
    expect(cosine([1, 0], [0, 0])).toBe(0);
  });
});

describe('meilleurs extraits', () => {
  const items = [
    { vector: [0, 1], item: 'nord' },
    { vector: [1, 0], item: 'est' },
    { vector: [1, 1], item: 'nord-est' },
    { vector: [-1, 0], item: 'ouest' },
  ];

  it('triés par score décroissant, k au plus', () => {
    const top = topK([1, 0.2], items, 2);
    expect(top.map((result) => result.item)).toEqual(['est', 'nord-est']);
    expect(top[0].score).toBeGreaterThan(top[1].score);
  });

  it('5 par défaut ; tous, triés, quand il y en a moins', () => {
    expect(topK([1, 0], items).map((result) => result.item)).toEqual(['est', 'nord-est', 'nord', 'ouest']);
    const many = Array.from({ length: 8 }, (_, index) => ({ vector: [1, index], item: index }));
    expect(topK([1, 0], many).map((result) => result.item)).toEqual([0, 1, 2, 3, 4]);
  });
});
