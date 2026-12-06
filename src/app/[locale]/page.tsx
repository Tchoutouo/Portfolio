import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ContactSection } from '@/components/contact/ContactSection';
import { GraphStatic } from '@/components/graph/GraphStatic';
import { Hero } from '@/components/home/Hero';
import { Services } from '@/components/home/Services';
import { SkillsTree } from '@/components/home/SkillsTree';
import { Header } from '@/components/layout/Header';
import { FeaturedProjects } from '@/components/projects/FeaturedProjects';
import type { Locale } from '@/i18n/routing';
import { getProfile } from '@/lib/content/resolve';
import { pageMetadata } from '@/lib/seo/metadata';

export async function generateMetadata({ params }: PageProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: 'home' });
  return pageMetadata({ locale: locale as Locale, href: '/', name: getProfile(locale as Locale, false).shortName, description: t('heroP') });
}

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <Header page="home" />
      <main>
        <Hero />
        <FeaturedProjects />
        <SkillsTree />
        <GraphStatic />
        <Services />
        <ContactSection id="travailler" />
      </main>
    </>
  );
}
