import { ArticleCard } from '@/components/og/cards';
import { routing, type Locale } from '@/i18n/routing';
import { listArticles } from '@/lib/blog';
import { articleCard } from '@/lib/seo/og';
import { renderOgImage } from '@/lib/seo/og-render';

// Image de partage d'un article. Comme les pages, un brouillon n'en a qu'en développement.
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => listArticles(locale).map(({ slug }) => ({ locale, slug })));
}

export async function GET(_request: Request, { params }: RouteContext<'/og/[locale]/blog/[slug]'>) {
  const { locale, slug } = await params;
  const meta = listArticles(locale as Locale).find((article) => article.slug === slug);
  if (!meta) return new Response(null, { status: 404 });
  return renderOgImage(<ArticleCard {...articleCard(locale as Locale, meta)} />);
}
