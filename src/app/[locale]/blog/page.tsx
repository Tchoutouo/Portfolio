import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { BlogCard } from '@/components/blog/ArticleCard';
import { BlogIndex } from '@/components/blog/BlogIndex';
import { Header } from '@/components/layout/Header';
import { JsonLd } from '@/components/seo/JsonLd';
import type { Locale } from '@/i18n/routing';
import { formatArticleDate, listArticles } from '@/lib/blog';
import { getBlog, type BlogPlaceholderView } from '@/lib/content/resolve';
import { breadcrumbJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { Main } from '@/components/layout/Main';

export async function generateMetadata({ params }: PageProps<'/[locale]/blog'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale });
  return pageMetadata({ locale: locale as Locale, href: '/blog', name: t('common.nav.blog'), description: t('blog.blogIntro') });
}

/**
 * Page Blog (Blog.dc.html). En production, seuls les articles publiés sont listés ; sans article,
 * la page annonce les premiers articles. Les cartes d'emplacement de la maquette n'apparaissent
 * qu'en développement.
 */
export default async function BlogPage({ params }: PageProps<'/[locale]/blog'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const blog = getBlog(locale as Locale);

  const articles: BlogCard[] = listArticles(locale as Locale).map((meta) => ({
    key: meta.slug,
    slug: meta.slug,
    theme: meta.theme,
    title: meta.title,
    excerpt: meta.excerpt,
    date: { iso: meta.date, label: formatArticleDate(locale as Locale, meta.date) },
    meta: t('blog.readTime', { count: meta.readingMinutes }),
  }));
  const placeholder = (card: BlogPlaceholderView, key: string): BlogCard => ({ key, slug: null, date: null, ...card });
  // La carte « À la une » de la maquette ne sert que tant qu'aucun article n'existe.
  const lead = articles.length === 0 && blog.featured ? [placeholder(blog.featured, 'emplacement-une')] : [];
  const cards = [...articles, ...lead, ...blog.placeholders.map((card, i) => placeholder(card, `emplacement-${i}`))];

  return (
    <>
      <Header page="blog" />
      <JsonLd
        data={breadcrumbJsonLd(locale as Locale, [
          { name: t('common.nav.blog'), href: '/blog' },
        ])}
      />
      <Main>
        <BlogIndex
          cards={cards}
          colors={blog.colors}
          header={
            <>
              <h1 className="m-0 font-display text-[clamp(44px,6vw,80px)] leading-none font-semibold tracking-[-0.035em]">{t('common.nav.blog')}</h1>
              <p className="m-0 max-w-[38em] text-[clamp(18px,1.6vw,21px)] leading-[1.55] text-muted">{t('blog.blogIntro')}</p>
            </>
          }
        />
      </Main>
    </>
  );
}
