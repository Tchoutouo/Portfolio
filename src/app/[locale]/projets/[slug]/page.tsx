import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/layout/Header';
import { content } from '@content/index';
import { routing } from '@/i18n/routing';
import { getProject } from '@/lib/content/resolve';

// Page provisoire d'un projet : remplacée par l'étude de cas ou la page légère à la tâche 11.
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => content.projects.map((project) => ({ locale, slug: project.slug })));
}

export default async function ProjectPage({ params }: PageProps<'/[locale]/projets/[slug]'>) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const project = getProject(locale as 'fr' | 'en', slug);
  if (!project) notFound();
  return (
    <>
      <Header page="project" />
      <main className="mx-auto max-w-[1200px] px-6 py-12">
        <h1 className="m-0 font-display text-[40px] font-semibold">{project.title}</h1>
      </main>
    </>
  );
}
