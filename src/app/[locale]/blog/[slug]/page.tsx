import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArticleLayout } from '@/components/blog/ArticleLayout';
import { Header } from '@/components/layout/Header';
import { JsonLd } from '@/components/seo/JsonLd';
import { routing, type Locale } from '@/i18n/routing';
import { formatArticleDate, getArticle, listArticles } from '@/lib/blog';
import { SHOW_PLACEHOLDERS } from '@/lib/content/missing';
import { getBlog, getProfile } from '@/lib/content/resolve';
import { blogPostingJsonLd, breadcrumbJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { articleHref } from '@/lib/seo/urls';
import { Main } from '@/components/layout/Main';

// Seuls les articles listés sont construits : en production, ni brouillon ni article inconnu.
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => listArticles(locale).map(({ slug }) => ({ locale, slug })));
}

export async function generateMetadata({ params }: PageProps<'/[locale]/blog/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params;
  const meta = listArticles(locale as Locale).find((article) => article.slug === slug);
  if (!meta) return {};
  // Un article peut n'exister que dans une langue : seules les langues présentes sont déclarées.
  const locales = routing.locales.filter((code) => listArticles(code).some((article) => article.slug === slug));
  return pageMetadata({ locale: locale as Locale, href: articleHref(slug), name: meta.title, description: meta.excerpt, locales, published: meta.date });
}

/** Un article du blog (Article.dc.html), écrit en MDX dans content/blog/{fr,en}/<slug>.mdx. */
export default async function ArticlePage({ params }: PageProps<'/[locale]/blog/[slug]'>) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const article = await getArticle(locale as Locale, slug);
  if (!article) notFound();
  const t = await getTranslations();

  return (
    <>
      <Header page="article" />
      <JsonLd
        data={breadcrumbJsonLd(locale as Locale, [
          { name: t('common.nav.blog'), href: '/blog' },
          { name: article.meta.title, href: articleHref(slug) },
        ])}
      />
      <JsonLd data={blogPostingJsonLd({ meta: article.meta, locale: locale as Locale, profile: getProfile(locale as Locale, false) })} />
      <Main>
        <ArticleLayout
          article={article}
          author={getProfile(locale as Locale).shortName}
          date={formatArticleDate(locale as Locale, article.meta.date)}
          color={getBlog(locale as Locale).colors[article.meta.theme]}
          placeholders={SHOW_PLACEHOLDERS}
        />
      </Main>
    </>
  );
}
