import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ArticleLayout } from '@/components/blog/ArticleLayout';
import { Header } from '@/components/layout/Header';
import { routing, type Locale } from '@/i18n/routing';
import { formatArticleDate, getArticle, listArticles } from '@/lib/blog';
import { SHOW_PLACEHOLDERS } from '@/lib/content/missing';
import { getBlog, getProfile } from '@/lib/content/resolve';

// Seuls les articles listés sont construits : en production, ni brouillon ni article inconnu.
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => listArticles(locale).map(({ slug }) => ({ locale, slug })));
}

/** Un article du blog (Article.dc.html), écrit en MDX dans content/blog/{fr,en}/<slug>.mdx. */
export default async function ArticlePage({ params }: PageProps<'/[locale]/blog/[slug]'>) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const article = await getArticle(locale as Locale, slug);
  if (!article) notFound();

  return (
    <>
      <Header page="article" />
      <main>
        <ArticleLayout
          article={article}
          author={getProfile(locale as Locale).shortName}
          date={formatArticleDate(locale as Locale, article.meta.date)}
          color={getBlog(locale as Locale).colors[article.meta.theme]}
          placeholders={SHOW_PLACEHOLDERS}
        />
      </main>
    </>
  );
}
