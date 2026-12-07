import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/layout/Header';
import { ProjectsGrid } from '@/components/projects/ProjectsGrid';
import { JsonLd } from '@/components/seo/JsonLd';
import { SectionTitle } from '@/components/ui/SectionTitle';
import type { Locale } from '@/i18n/routing';
import { SHOW_PLACEHOLDERS } from '@/lib/content/missing';
import { getProjects } from '@/lib/content/resolve';
import { breadcrumbJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { Main } from '@/components/layout/Main';

export async function generateMetadata({ params }: PageProps<'/[locale]/projets'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale });
  return pageMetadata({ locale: locale as Locale, href: '/projets', name: t('common.nav.projects'), description: t('projects.pIntro') });
}

/** Page Projets (Projects.dc.html) : tous les projets, filtrables par catégorie. */
export default async function ProjectsPage({ params }: PageProps<'/[locale]/projets'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  return (
    <>
      <Header page="projects" />
      <JsonLd
        data={breadcrumbJsonLd(locale as Locale, [
          { name: t('common.nav.projects'), href: '/projets' },
        ])}
      />
      <Main>
        <section id="travaux" className="relative" aria-labelledby="projets-titre">
          <div className="yv-sec mx-auto flex max-w-300 flex-col gap-9 px-6 pt-18 pb-26">
            <ProjectsGrid
              projects={getProjects(locale as Locale)}
              placeholders={SHOW_PLACEHOLDERS}
              header={<SectionTitle as="h1" id="projets-titre" title={t('common.nav.projects')} intro={t('projects.pIntro')} />}
            />
          </div>
        </section>
      </Main>
    </>
  );
}
