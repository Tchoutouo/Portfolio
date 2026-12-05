import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import type { BlogTheme } from '@/lib/content/schemas';
import { GraphMotif } from '@/components/ui/GraphMotif';

export type BlogCard = {
  key: string;
  /** null : carte d'emplacement de la maquette (développement), sans lien. */
  slug: string | null;
  theme: BlogTheme;
  title: string;
  excerpt: string;
  /** Date d'un article : ISO pour <time>, et telle qu'affichée. */
  date: { iso: string; label: string } | null;
  /** « 3 min de lecture » ; pour une carte d'emplacement, toute la ligne de la maquette. */
  meta: string;
};

/** Couleur de texte d'une catégorie, lisible dans les deux thèmes (Blog.dc.html : lc). */
const TEXT_COLOR: Record<string, string> = {
  '#C6F15B': 'var(--link)',
  '#00C9D8': 'var(--research)',
  '#F47721': 'var(--accent)',
  '#835CFF': 'var(--violet)',
};

type Props = {
  card: BlogCard;
  /** Couleur du thème : nœud central du motif et catégorie. */
  color: string;
  /** Grande carte « À la une ». */
  featured?: boolean;
};

/** Carte d'article du blog (Blog.dc.html) : grande carte « À la une » ou carte de la grille. */
export function ArticleCard({ card, color, featured = false }: Props) {
  const t = useTranslations('blog');
  const category = t(`categories.${card.theme}`);
  const meta = (
    <>
      {card.date ? (
        <>
          <time dateTime={card.date.iso}>{card.date.label}</time>
          {' · '}
        </>
      ) : null}
      {card.meta}
    </>
  );

  const inner: ReactNode = featured ? (
    <>
      <span className="blog-thumb">
        <GraphMotif color="#C6F15B" />
        <span className="pg-status absolute top-4.5 left-4.5 bg-lime text-ink">{t('blogFeat')}</span>
      </span>
      <span className="flex flex-col justify-center gap-3.5 p-8">
        <span className="text-[13px] font-semibold text-accent">{category}</span>
        <h2 className="m-0 font-display text-[30px] leading-[1.15] font-semibold tracking-[-0.02em]">{card.title}</h2>
        <span className="text-[16px] leading-[1.6] text-muted">{card.excerpt}</span>
        <span className="text-[13px] text-muted">{meta}</span>
      </span>
    </>
  ) : (
    <>
      <span className="blog-thumb">
        <GraphMotif color={color} />
      </span>
      <span className="flex flex-auto flex-col gap-2.5 p-5">
        <span className="text-[12.5px] font-semibold" style={{ color: TEXT_COLOR[color] ?? color }}>
          {category}
        </span>
        <h2 className="m-0 font-display text-[19px] leading-[1.3] font-semibold">{card.title}</h2>
        <span className="text-[14.5px] leading-[1.55] text-muted">{card.excerpt}</span>
        <span className="mt-auto text-[12.5px] text-muted">{meta}</span>
      </span>
    </>
  );

  const className = `pg-card ${featured ? 'blog-feat' : 'blog-card'}`;
  return card.slug !== null ? (
    <Link href={{ pathname: '/blog/[slug]', params: { slug: card.slug } }} className={className}>
      {inner}
    </Link>
  ) : (
    <div className={className}>{inner}</div>
  );
}
