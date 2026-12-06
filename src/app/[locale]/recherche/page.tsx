import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/layout/Header';
import { PublicationsList } from '@/components/research/PublicationsList';
import { Themes } from '@/components/research/Themes';
import type { Locale } from '@/i18n/routing';
import { getPublications } from '@/lib/content/resolve';
import { pageMetadata } from '@/lib/seo/metadata';

export async function generateMetadata({ params }: PageProps<'/[locale]/recherche'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: 'research' });
  return pageMetadata({ locale: locale as Locale, href: '/recherche', name: t('pubTitle'), description: t('pubIntro') });
}

/**
 * Page Publications (Publications.dc.html) : thèmes de recherche, puis articles filtrables.
 * En production, un article sans titre (en préparation) n'est pas listé (getPublications).
 */
export default async function ResearchPage({ params }: PageProps<'/[locale]/recherche'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const { themes, publications } = getPublications(locale as Locale);

  return (
    <>
      <Header page="research" />
      <main>
        <section className="mx-auto flex max-w-300 flex-col gap-5.5 px-6 pt-14 pb-10">
          <span className="text-[13px] font-semibold tracking-[0.1em] text-accent uppercase">{t('common.nav.research')}</span>
          <h1 className="m-0 font-display text-[clamp(44px,6vw,80px)] leading-none font-semibold tracking-[-0.035em]">{t('research.pubTitle')}</h1>
          <p className="m-0 max-w-[38em] text-[clamp(18px,1.6vw,21px)] leading-[1.55] text-muted">{t('research.pubIntro')}</p>
        </section>
        <Themes themes={themes} />
        <PublicationsList publications={publications} />
      </main>
    </>
  );
}
