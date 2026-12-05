import { setRequestLocale } from 'next-intl/server';
import { ContactSection } from '@/components/contact/ContactSection';
import { Hero } from '@/components/home/Hero';
import { Services } from '@/components/home/Services';
import { SkillsTree } from '@/components/home/SkillsTree';
import { Header } from '@/components/layout/Header';
import { FeaturedProjects } from '@/components/projects/FeaturedProjects';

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
        {/* Tâche 9 : graphe des relations (#relations), entre les compétences et les services. */}
        <Services />
        <ContactSection id="travailler" />
      </main>
    </>
  );
}
