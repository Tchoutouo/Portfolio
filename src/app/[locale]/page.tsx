import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import photo from '@/assets/yvan-photo.jpg';
import { ContactSection } from '@/components/contact/ContactSection';
import { GraphStatic } from '@/components/graph/GraphStatic';
import { Hero } from '@/components/home/Hero';
import { Services } from '@/components/home/Services';
import { SkillsTree } from '@/components/home/SkillsTree';
import { Header } from '@/components/layout/Header';
import { FeaturedProjects } from '@/components/projects/FeaturedProjects';
import { JsonLd } from '@/components/seo/JsonLd';
import type { Locale } from '@/i18n/routing';
import { getProfile } from '@/lib/content/resolve';
import { personJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { absoluteUrl } from '@/lib/seo/urls';
import { Main } from '@/components/layout/Main';

export async function generateMetadata({ params }: PageProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: 'home' });
  return pageMetadata({ locale: locale as Locale, href: '/', name: getProfile(locale as Locale, false).shortName, description: t('heroP') });
}

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('seo');
  const person = personJsonLd({ profile: getProfile(locale as Locale, false), role: t('role'), image: absoluteUrl(photo.src) });
  return (
    <>
      <Header page="home" />
      <JsonLd data={person} />
      <Main>
        <Hero />
        <FeaturedProjects />
        {/* Sections du bas rendues à leur approche (yv-later, base.css). Le navigateur les rend à
            un écran et demi de la vue, avant que le graphe ne se prépare (600 px, GraphActivator). */}
        <div className="yv-later">
          <SkillsTree />
        </div>
        <div className="yv-later">
          <GraphStatic />
        </div>
        <div className="yv-later">
          <Services />
        </div>
        <div className="yv-later">
          <ContactSection id="travailler" />
        </div>
      </Main>
    </>
  );
}
