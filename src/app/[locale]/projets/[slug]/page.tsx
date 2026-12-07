import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArchDiagram } from '@/components/case-study/ArchDiagram';
import { CaseStudyCover, CaseStudyHeader } from '@/components/case-study/CaseStudyHeader';
import { FactsAside, type Fact } from '@/components/case-study/FactsAside';
import { NextProject } from '@/components/case-study/NextProject';
import { ResultsTable } from '@/components/case-study/ResultsTable';
import { h2Class, TextSection } from '@/components/case-study/Section';
import { StepsList } from '@/components/case-study/StepsList';
import { Header } from '@/components/layout/Header';
import { StackPills } from '@/components/projects/StackLogo';
import { JsonLd } from '@/components/seo/JsonLd';
import { content } from '@content/index';
import { routing, type Locale } from '@/i18n/routing';
import { SHOW_PLACEHOLDERS } from '@/lib/content/missing';
import { getProjectPage, nextProject, type ProjectPage } from '@/lib/content/resolve';
import { breadcrumbJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { projectHref } from '@/lib/seo/urls';
import { Main } from '@/components/layout/Main';

// Les 16 projets, dans les deux langues ; tout autre slug répond 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => content.projects.map((project) => ({ locale, slug: project.slug })));
}

export async function generateMetadata({ params }: PageProps<'/[locale]/projets/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params;
  const page = getProjectPage(locale as Locale, slug, false);
  if (!page) return {};
  const description = page.kind === 'full' ? page.study.lede : page.project.summary;
  return pageMetadata({ locale: locale as Locale, href: projectHref(slug), name: page.project.title, description });
}

/**
 * Page d'un projet (CaseStudy.dc.html) : étude de cas complète pour KG-Builder, GOO AI et
 * Solvilo ; page légère pour les autres (en-tête, couverture, fiche, projet suivant).
 * Une section dont le contenu manque n'est pas rendue.
 */
export default async function ProjectPage({ params }: PageProps<'/[locale]/projets/[slug]'>) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const page = getProjectPage(locale as Locale, slug);
  if (!page) notFound();
  const t = await getTranslations();
  const { project } = page;
  const next = nextProject(locale as Locale, slug);
  const full = page.kind === 'full';

  return (
    <>
      <Header page="project" />
      <JsonLd
        data={breadcrumbJsonLd(locale as Locale, [
          { name: t('common.nav.projects'), href: '/projets' },
          { name: project.title, href: projectHref(slug) },
        ])}
      />
      <Main>
        <CaseStudyHeader
          title={project.title}
          kind={full ? page.study.kind : project.kind}
          team={project.team}
          ribbon={project.ribbon}
          lede={full ? page.study.lede : project.summary}
        />
        <CaseStudyCover cover={project.cover} accent={project.accent} placeholders={SHOW_PLACEHOLDERS} />
        {full ? <CaseStudyBody page={page} /> : <LightBody page={page} />}
        {next ? <NextProject label={t(full ? 'caseStudy.nextCase' : 'caseStudy.nextProject')} slug={next.slug} title={next.title} /> : null}
      </Main>
    </>
  );
}

async function CaseStudyBody({ page }: { page: Extract<ProjectPage, { kind: 'full' }> }) {
  const t = await getTranslations('caseStudy');
  const { study } = page;
  const facts: Fact[] = study.facts.flatMap((fact) =>
    fact.value === null ? [] : [{ label: fact.label, value: fact.value, emphasis: fact.emphasis }],
  );
  const links = study.links.map((link) => ({ label: t(`links.${link.kind}`), href: link.href }));
  const rows = (study.table?.rows ?? []).flatMap((row) => (row.value === null ? [] : [{ model: row.model, value: row.value }]));

  return (
    <section className="mx-auto flex max-w-300 flex-wrap items-start gap-x-18 gap-y-12 px-6 pb-26">
      <FactsAside label={t('facts')} facts={facts} links={links} />
      <article className="flex max-w-180 min-w-0 flex-[999_1_560px] flex-col gap-14">
        {study.context ? <TextSection title={t('hContext')}>{study.context}</TextSection> : null}
        {study.problem ? <TextSection title={t('hProblem')}>{study.problem}</TextSection> : null}
        {study.arch.length > 0 ? <ArchDiagram title={t('hArch')} rows={study.arch} note={study.archNote} /> : null}
        {study.steps.length > 0 ? <StepsList title={t('hSteps')} steps={study.steps} /> : null}
        <div className="flex flex-col gap-4.5">
          <h2 className={h2Class}>{t('hResults')}</h2>
          <div className="flex flex-wrap items-baseline gap-3.5">
            <span className="font-display text-[56px] leading-none font-bold tracking-[-0.03em] text-accent">{study.metric}</span>
            <span className="text-[16px] text-muted">{study.metricLabel}</span>
          </div>
          {study.results ? <p className="m-0 text-[18px] leading-[1.7] text-muted">{study.results}</p> : null}
          {study.table ? <ResultsTable caption={study.table.caption} modelLabel={t('model')} rows={rows} /> : null}
        </div>
        {study.learn ? <TextSection title={t('hLearn')}>{study.learn}</TextSection> : null}
      </article>
    </section>
  );
}

/** Page légère : la fiche du projet (rôle, point clé, pile, liens) sur toute la largeur. */
async function LightBody({ page }: { page: Extract<ProjectPage, { kind: 'light' }> }) {
  const t = await getTranslations();
  const { project } = page;
  const facts: Fact[] = [];
  if (project.role) facts.push({ label: t('projects.role'), value: project.role });
  if (project.metric) {
    facts.push({
      label: t('projects.keyPoint'),
      emphasis: true,
      value: (
        <>
          {project.metric}
          {project.metricLabel ? <span className="font-sans text-[16px] font-normal text-muted"> {project.metricLabel}</span> : null}
        </>
      ),
    });
  }
  facts.push({ label: t('projects.skillsUsed'), value: <StackPills stack={project.stack} className="mt-1.5" /> });
  const links = project.links.flatMap((link) =>
    link.kind === 'caseStudy' ? [] : [{ label: t(`projects.links.${link.kind}`), href: link.href }],
  );

  return (
    <section className="mx-auto max-w-300 px-6 pb-26">
      <FactsAside label={t('caseStudy.facts')} facts={facts} links={links} wide />
    </section>
  );
}
