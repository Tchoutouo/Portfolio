import { content } from '@content/index';
import { ProjectCard } from '@/components/og/cards';
import { routing, type Locale } from '@/i18n/routing';
import { projectCard } from '@/lib/seo/og';
import { renderOgImage } from '@/lib/seo/og-render';

// Image de partage d'un projet (étude de cas ou page légère), dans chaque langue. Précalculée
// au build ; tout autre slug répond 404.
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => content.projects.map(({ slug }) => ({ locale, slug })));
}

export async function GET(_request: Request, { params }: RouteContext<'/og/[locale]/projets/[slug]'>) {
  const { locale, slug } = await params;
  const card = projectCard(locale as Locale, slug);
  if (!card) return new Response(null, { status: 404 });
  return renderOgImage(<ProjectCard {...card} />);
}
