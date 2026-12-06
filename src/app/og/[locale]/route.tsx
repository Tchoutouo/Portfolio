import { HomeCard } from '@/components/og/cards';
import { routing, type Locale } from '@/i18n/routing';
import { homeCard } from '@/lib/seo/og';
import { renderOgImage } from '@/lib/seo/og-render';

// Image de partage de l'accueil, reprise par les pages de rubrique. Précalculée au build ;
// toute autre langue répond 404.
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function GET(_request: Request, { params }: RouteContext<'/og/[locale]'>) {
  const { locale } = await params;
  return renderOgImage(<HomeCard {...homeCard(locale as Locale)} />);
}
