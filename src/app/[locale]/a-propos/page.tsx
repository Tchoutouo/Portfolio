import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import photo from '@/assets/yvan-photo.jpg';
import { AboutHero } from '@/components/about/AboutHero';
import { Education } from '@/components/about/Education';
import { Timeline } from '@/components/about/Timeline';
import { ContactSection } from '@/components/contact/ContactSection';
import { Header } from '@/components/layout/Header';
import { JsonLd } from '@/components/seo/JsonLd';
import type { Locale } from '@/i18n/routing';
import { getProfile } from '@/lib/content/resolve';
import { breadcrumbJsonLd, personJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { absoluteUrl } from '@/lib/seo/urls';
import { Main } from '@/components/layout/Main';

export async function generateMetadata({ params }: PageProps<'/[locale]/a-propos'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale });
  return pageMetadata({ locale: locale as Locale, href: '/a-propos', name: t('common.nav.about'), description: t('about.aP1') });
}

/** Page À propos (Contact.dc.html) : présentation, parcours, formations, puis contact. */
export default async function AboutPage({ params }: PageProps<'/[locale]/a-propos'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const person = personJsonLd({ profile: getProfile(locale as Locale, false), role: t('seo.role'), image: absoluteUrl(photo.src) });

  return (
    <>
      <Header page="about" />
      <JsonLd data={person} />
      <JsonLd
        data={breadcrumbJsonLd(locale as Locale, [
          { name: t('common.nav.about'), href: '/a-propos' },
        ])}
      />
      <Main>
        <AboutHero />
        {/* Sections du bas rendues à leur approche (yv-later, base.css). */}
        <div className="yv-later">
          <Timeline />
        </div>
        <div className="yv-later">
          <Education />
        </div>
        <div className="yv-later">
          <ContactSection id="contact" />
        </div>
      </Main>
    </>
  );
}
