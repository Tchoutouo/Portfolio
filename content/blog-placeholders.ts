// Cartes d'emplacement du blog (Blog.dc.html) : affichées seulement en développement,
// tant qu'aucun article n'est publié. Les noms de catégorie viennent des messages (blog.categories).
import type { BlogPlaceholder, BlogTheme } from '@/lib/content/schemas';
import { missing } from '@/lib/content/missing';

export const blogThemeColors: Record<BlogTheme, string> = {
  agents: '#F47721',
  genai: '#C6F15B',
  research: '#00C9D8',
  dev: '#835CFF',
  teaching: '#C6F15B',
};

function card(theme: BlogTheme): BlogPlaceholder {
  return {
    theme,
    fr: {
      title: missing("[Titre de l'article à rédiger]"),
      excerpt: missing('[Résumé en deux lignes : le problème traité et ce que le lecteur apprend.]'),
      meta: missing('[Date] · [x] min de lecture'),
    },
    en: {
      title: missing('[Article title to write]'),
      excerpt: missing('[Two-line summary: the problem covered and what the reader learns.]'),
      meta: missing('[Date] · [x] min read'),
    },
  };
}

export const blogFeatured: BlogPlaceholder = card('agents');

export const blogPlaceholders: BlogPlaceholder[] = (['agents', 'genai', 'research', 'dev', 'teaching', 'agents'] as const).map(card);
