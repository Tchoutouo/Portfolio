import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AboutHero } from '@/components/about/AboutHero';
import { Education } from '@/components/about/Education';
import { Timeline } from '@/components/about/Timeline';
import { ContactSection } from '@/components/contact/ContactSection';
import { Header } from '@/components/layout/Header';
import type { Locale } from '@/i18n/routing';
import { pageTitle } from '@/lib/title';

export async function generateMetadata({ params }: PageProps<'/[locale]/a-propos'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: 'common.nav' });
  return { title: pageTitle(t('about')) };
}

/** Page À propos (Contact.dc.html) : présentation, parcours, formations, puis contact. */
export default async function AboutPage({ params }: PageProps<'/[locale]/a-propos'>) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      <Header page="about" />
      <main>
        <AboutHero />
        <Timeline />
        <Education />
        <ContactSection id="contact" />
      </main>
    </>
  );
}
