import { setRequestLocale } from 'next-intl/server';
import { Hero } from '@/components/home/Hero';
import { Header } from '@/components/layout/Header';
import { FeaturedProjects } from '@/components/projects/FeaturedProjects';

// Les sections Compétences, graphe, Services et « Travailler ensemble » arrivent aux tâches 8 et 9.
export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <Header page="home" />
      <main>
        <Hero />
        <FeaturedProjects />
      </main>
    </>
  );
}
