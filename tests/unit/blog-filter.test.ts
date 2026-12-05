import { describe, expect, it } from 'vitest';
import type { BlogTheme } from '@/lib/content/schemas';
import { splitFeatured, visibleBlogFilters } from '@/lib/blog-filter';

const card = (key: string, theme: BlogTheme) => ({ key, theme });
const cards = [card('a', 'agents'), card('b', 'genai'), card('c', 'research'), card('d', 'agents')];

describe('visibleBlogFilters', () => {
  it('« Tous », puis les seuls thèmes présents, dans l’ordre de la maquette', () => {
    expect(visibleBlogFilters(cards)).toEqual(['all', 'genai', 'agents', 'research']);
  });

  it('sans article, aucun filtre', () => {
    expect(visibleBlogFilters([])).toEqual([]);
  });
});

describe('splitFeatured', () => {
  it('« Tous » : le premier article est à la une, les autres vont dans la grille', () => {
    const { featured, rest } = splitFeatured(cards, 'all');
    expect(featured?.key).toBe('a');
    expect(rest.map((c) => c.key)).toEqual(['b', 'c', 'd']);
  });

  it('un thème : rien à la une, tous les articles du thème dans la grille', () => {
    const { featured, rest } = splitFeatured(cards, 'agents');
    expect(featured).toBeNull();
    expect(rest.map((c) => c.key)).toEqual(['a', 'd']);
  });

  it('sans article, rien', () => {
    expect(splitFeatured([], 'all')).toEqual({ featured: null, rest: [] });
  });
});
