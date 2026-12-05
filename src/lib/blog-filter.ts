// Page Blog (Blog.dc.html) : filtres par thème et article à la une.
import type { BlogTheme } from '@/lib/content/schemas';

export type BlogFilter = 'all' | BlogTheme;

/** Ordre des filtres de la maquette (CATS). */
export const BLOG_FILTERS: readonly BlogFilter[] = ['all', 'genai', 'agents', 'research', 'dev', 'teaching'];

/** « Tous » et les thèmes qui ont au moins un article : un filtre vide disparaît (spec, contenus manquants). */
export function visibleBlogFilters(cards: readonly { theme: BlogTheme }[]): BlogFilter[] {
  return BLOG_FILTERS.filter((filter) => cards.some((card) => filter === 'all' || card.theme === filter));
}

/**
 * Sous « Tous », le premier article (le plus récent) passe à la une et les autres vont dans la
 * grille ; sous un thème, tous les articles du thème vont dans la grille.
 */
export function splitFeatured<T extends { theme: BlogTheme }>(cards: readonly T[], filter: BlogFilter): { featured: T | null; rest: T[] } {
  if (filter === 'all') return { featured: cards[0] ?? null, rest: cards.slice(1) };
  return { featured: null, rest: cards.filter((card) => card.theme === filter) };
}
