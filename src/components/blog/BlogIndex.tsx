'use client';

import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { splitFeatured, visibleBlogFilters, type BlogFilter } from '@/lib/blog-filter';
import type { BlogTheme } from '@/lib/content/schemas';
import { ArticleCard, type BlogCard } from './ArticleCard';
import { GraphMotif } from '@/components/ui/GraphMotif';

type Props = {
  /** Articles du plus récent au plus ancien, puis cartes d'emplacement (développement). */
  cards: BlogCard[];
  colors: Record<BlogTheme, string>;
  /** Titre et introduction de la page, au-dessus des filtres. */
  header: ReactNode;
};

/**
 * Page Blog (Blog.dc.html) : filtres par thème, article à la une, grille et compteur annoncé.
 * Sans article, la page garde sa mise en page et annonce les premiers articles (spec).
 */
export function BlogIndex({ cards, colors, header }: Props) {
  const t = useTranslations('blog');
  const [filter, setFilter] = useState<BlogFilter>('all');
  const filters = visibleBlogFilters(cards);
  const { featured, rest } = splitFeatured(cards, filter);

  return (
    <>
      <section className="mx-auto flex max-w-300 flex-col gap-5.5 px-6 pt-14 pb-9">
        {header}
        {filters.length > 0 ? (
          <div role="group" aria-label={t('blogFilter')} className="mt-1.5 flex flex-wrap gap-2">
            {filters.map((id) => (
              <button key={id} type="button" className="pg-chip" aria-pressed={id === filter} onClick={() => setFilter(id)}>
                {t(`categories.${id}`)}
              </button>
            ))}
          </div>
        ) : null}
      </section>
      <section className="mx-auto flex max-w-300 flex-col gap-5 px-6 pb-26">
        {cards.length === 0 ? (
          <div className="pg-card blog-feat">
            <span className="blog-thumb">
              <GraphMotif color="#C6F15B" />
            </span>
            <p className="m-0 self-center p-8 font-display text-[30px] leading-[1.15] font-semibold tracking-[-0.02em]">{t('soon')}</p>
          </div>
        ) : (
          <>
            {featured ? <ArticleCard card={featured} color={colors[featured.theme]} featured /> : null}
            <p role="status" className="yv-sr m-0">
              {t('blogCount', { count: rest.length + (featured ? 1 : 0) })}
            </p>
            {rest.length > 0 ? (
              <ul role="list" className="blog-grid m-0 list-none p-0">
                {rest.map((card) => (
                  <li key={card.key}>
                    <ArticleCard card={card} color={colors[card.theme]} />
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        )}
      </section>
    </>
  );
}
