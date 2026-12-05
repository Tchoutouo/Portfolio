import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ContactSection } from '@/components/contact/ContactSection';
import { GraphStatic } from '@/components/graph/GraphStatic';
import { Hero } from '@/components/home/Hero';
import { Services } from '@/components/home/Services';
import { SkillsTree } from '@/components/home/SkillsTree';
import { Header } from '@/components/layout/Header';
import { FeaturedProjects } from '@/components/projects/FeaturedProjects';
import type { Locale } from '@/i18n/routing';
import { getProfile } from '@/lib/content/resolve';
import { pageTitle } from '@/lib/title';

export async function generateMetadata({ params }: PageProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params;
  return { title: pageTitle(getProfile(locale as Locale).shortName) };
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
