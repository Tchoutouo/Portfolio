import { getTranslations } from 'next-intl/server';
import { Avatar } from '@/components/ui/Avatar';
import { Link } from '@/i18n/navigation';
import { eventAttributes } from '@/lib/analytics';
import type { Article } from '@/lib/blog';
import { Toc } from './Toc';
import { GraphMotif } from '@/components/ui/GraphMotif';

type Props = {
  article: Article;
  author: string;
  /** Date telle qu'affichée (« 5 décembre 2026 »). */
  date: string;
  /** Couleur du thème, au centre du motif de l'illustration. */
  color: string;
  /** Emplacements visibles (développement) : légende « [Illustration de l'article] ». */
  placeholders: boolean;
};

/** Modèle d'article (Article.dc.html) : en-tête, illustration, sommaire, corps MDX et appel au contact. */
export async function ArticleLayout({ article, author, date, color, placeholders }: Props) {
  const t = await getTranslations();
  const { meta, content, toc } = article;
  return (
    <article>
      <header className="mx-auto flex max-w-205 flex-col gap-5 px-6 pt-14 pb-8">
        <nav aria-label={t('common.crumb')} className="flex gap-2 text-[14px] text-muted">
          <Link href="/blog" className="yv-ul">
            {t('common.nav.blog')}
          </Link>
          <span aria-hidden="true">/</span>
          <span>{t(`blog.categories.${meta.theme}`)}</span>
        </nav>
        <h1 className="m-0 font-display text-[clamp(36px,4.6vw,58px)] leading-[1.06] font-semibold tracking-[-0.03em]">{meta.title}</h1>
        <p className="m-0 text-[20px] leading-[1.55] text-muted">{meta.excerpt}</p>
        <div className="flex items-center gap-3">
          <Avatar size={48} />
          <span className="flex flex-col gap-0.5">
            <span className="text-[15px] font-semibold">{author}</span>
            <span className="text-[13px] text-muted">
              <time dateTime={meta.date}>{date}</time> · {t('blog.readTime', { count: meta.readingMinutes })}
            </span>
          </span>
        </div>
      </header>
      <div className="mx-auto max-w-275 px-6 pb-6">
        <div className="art-cover">
          <GraphMotif color={color} />
          {placeholders ? <span className="absolute bottom-3.5 left-4.5 text-[13px] text-[#B5C2C4]">{t('placeholders.artFig')}</span> : null}
        </div>
      </div>
      <div className="art-wrap">
        {toc.length > 0 ? <Toc entries={toc} /> : null}
        <div className="art-body">
          {content}
          {/* Les deux lignes gardent l'interligne 1,75 du corps de l'article, comme dans la maquette. */}
          <div className="pg-card mt-6 flex flex-wrap items-center justify-between gap-4 p-6.5">
            <span className="flex flex-col gap-1">
              <span className="font-display text-[20px] font-semibold">{t('article.artCtaT')}</span>
              <span className="text-[15px] text-muted">{t('article.artCta')}</span>
            </span>
            <Link
              href={{ pathname: '/', hash: 'travailler' }}
              {...eventAttributes('contact_cta_click', { location: 'article' })}
              className="yv-btn yv-primary inline-flex h-12 items-center rounded-full bg-lime px-5.5 text-[15px] leading-none font-semibold text-ink no-underline [--focus:#C6F15B]"
            >
              {t('common.ctaNav')}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
