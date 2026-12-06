/**
 * Extraits du contenu du site. L'assistant y cherche, par similarité, de quoi répondre
 * (spec § 5.6).
 *
 * Tout vient des vues de production (sans emplacement « [à préciser] ») et des messages du site :
 * un champ manquant est sauté. Le code n'ajoute que des libellés de liaison.
 *
 * Chaque extrait garde sa source : la page ou la section citée sous la réponse. Les numéros de
 * téléphone n'y figurent pas, l'assistant renvoie vers le formulaire.
 */
import { createTranslator } from 'next-intl';
import type { Locale } from '@/i18n/routing';
import { getCareer, getCaseStudy, getHome, getProfile, getProjects, getPublications, type TimelineEntryView } from '@/lib/content/resolve';
import { localePath, projectHref } from '@/lib/seo/urls';
import en from '../../../messages/en.json';
import fr from '../../../messages/fr.json';
import { publicEmail, sectionSource } from './kb';
import type { AssistantSource } from './protocol';

export type Chunk = { id: string; locale: Locale; text: string; source: AssistantSource };

const MESSAGES = { fr, en } as const;

/** Libellés de liaison qui n'existent pas dans les messages du site. */
const GLUE = {
  fr: {
    intro: "Présentation d'Yvan, écrite par lui à la première personne :",
    figures: 'En chiffres',
    email: 'E-mail',
    timeZone: 'Fuseau horaire',
    form: 'Formulaire de contact',
    formWhere: "en bas de l'accueil et de la page À propos",
    project: 'Projet',
    stack: 'Technologies',
    paper: 'Article',
    authors: 'Auteurs',
    abstract: 'Résumé',
    themes: 'Thèmes de recherche',
  },
  en: {
    intro: "Yvan's own introduction, written in the first person:",
    figures: 'Key figures',
    email: 'Email',
    timeZone: 'Time zone',
    form: 'Contact form',
    formWhere: 'at the bottom of the home and About pages',
    project: 'Project',
    stack: 'Technologies',
    paper: 'Paper',
    authors: 'Authors',
    abstract: 'Abstract',
    themes: 'Research themes',
  },
} as const;

const STAT_LABEL = { years: 'home.stYears', projects: 'home.stProjects', papers: 'home.stPapers' } as const;

type Line = string | null | undefined;

const upperFirst = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
const lowerFirst = (value: string) => value.charAt(0).toLowerCase() + value.slice(1);

export function buildChunks(locale: Locale): Chunk[] {
  const t = createTranslator({ locale, messages: MESSAGES[locale] });
  const glue = GLUE[locale];
  const sep = locale === 'fr' ? ' : ' : ': ';
  const field = (label: string, value: Line): Line => (value ? `${label}${sep}${value}` : null);

  const chunks: Chunk[] = [];
  /** Un extrait : un titre, puis ses lignes ; sans aucune ligne de contenu, il n'existe pas. */
  const add = (id: string, source: AssistantSource, heading: string, body: Line[]) => {
    const lines = body.filter((line): line is string => typeof line === 'string' && line.trim() !== '');
    if (lines.length > 0) chunks.push({ id, locale, text: [heading, ...lines].join('\n'), source });
  };

  const profile = getProfile(locale, false);
  const home = getHome(locale, false);
  const projects = getProjects(locale, false);
  const homeSource: AssistantSource = { label: upperFirst(t('common.home')), href: localePath(locale, '/') };
  const aboutSource: AssistantSource = { label: t('common.nav.about'), href: localePath(locale, '/a-propos') };

  add('intro', homeSource, `${profile.name}${t('home.heroRole')}.`, [t('home.heroWords'), t('home.heroP'), `${t('home.avail')}.`]);
  add(
    'stats',
    homeSource,
    glue.figures,
    home.stats.map(({ key, value, plus }) => `${plus ? '+' : ''}${value} ${t(STAT_LABEL[key])}`),
  );
  add('bio', aboutSource, glue.intro, [
    t('about.aP1'),
    t('about.aP2'),
    `${t('about.aBased')} ${t('about.aCity')}.`,
    `${field(t('about.aLangs'), t('about.aLangsV'))}.`,
    `${field(t('about.aAvail'), t('about.aAvailV'))}.`,
  ]);
  add('contact', sectionSource('contact', locale), t('common.nav.contact'), [
    field(glue.email, publicEmail(locale)),
    field('LinkedIn', profile.linkedin.href),
    field('GitHub', profile.github.href),
    field('Google Scholar', profile.scholar),
    `${t('about.aBased')} ${t('about.aCity')}`,
    field(glue.timeZone, profile.timeZone),
    field(glue.form, glue.formWhere),
  ]);

  const career = getCareer(locale, false);
  const timeline = (prefix: string, section: string, entries: TimelineEntryView[]) => {
    for (const entry of entries) {
      add(`${prefix}-${entry.id}`, sectionSource('parcours', locale), `${t('about.tlTitle')} — ${section}`, [
        `${entry.title}, ${entry.org}${entry.date ? ` (${entry.date})` : ''}`,
        entry.text,
        entry.tags.length > 0 ? field(t('research.pubKw'), entry.tags.join(', ')) : null,
      ]);
    }
  };
  timeline('exp', t('about.exp'), career.experience);
  timeline('research', t('about.research'), career.research);
  for (const school of career.education) {
    add(`edu-${school.id}`, sectionSource('formations', locale), t('about.edTitle'), [
      `${school.title}, ${school.school}${school.place ? `, ${school.place}` : ''} (${school.statusLabel})`,
      school.note,
    ]);
  }

  for (const project of projects) {
    const source: AssistantSource = { label: project.title, href: localePath(locale, projectHref(project.slug)) };
    add(`project-${project.slug}`, source, `${glue.project}${sep}${project.title}${project.kind ? ` (${project.kind})` : ''}`, [
      project.summary,
      field(t('projects.role'), project.role),
      project.team ? t('projects.teamLine') : null,
      field(glue.stack, project.stack.map((item) => item.label).join(', ')),
      project.metric && project.metricLabel ? field(t('projects.keyPoint'), `${project.metric} ${project.metricLabel}`) : null,
      ...project.links.map((link) => (link.kind === 'caseStudy' ? null : field(t(`projects.links.${link.kind}`), link.href))),
    ]);

    const study = getCaseStudy(locale, project.slug, false);
    if (!study) continue;
    const part = (name: string, label: string, body: Line[]) =>
      add(`study-${project.slug}-${name}`, source, `${project.title} — ${label}`, body);
    part('context', t('caseStudy.hContext'), [study.lede, study.context]);
    part('problem', t('caseStudy.hProblem'), [study.problem]);
    part('arch', t('caseStudy.hArch'), [
      study.archNote,
      ...study.arch.map((row) => row.map(({ label, sub }) => (sub ? `${label} (${sub})` : label)).join(', ')),
    ]);
    study.steps.forEach((step, index) => {
      part(`step-${index + 1}`, `${t('caseStudy.hSteps')} ${index + 1}${sep}${step.title}`, [step.text]);
    });
    part('results', t('caseStudy.hResults'), [study.results, `${study.metric} ${study.metricLabel}`]);
    part('facts', t('caseStudy.facts'), study.facts.map(({ label, value }) => field(label, value)));
    if (study.table) part('table', study.table.caption, study.table.rows.map(({ model, value }) => field(model, value)));
    part('learn', t('caseStudy.hLearn'), [study.learn]);
  }

  const research = getPublications(locale, false);
  for (const paper of research.publications) {
    if (!paper.title) continue;
    add(`pub-${paper.id}`, sectionSource('pubs', locale), `${glue.paper}${sep}${paper.title}${paper.gloss ? ` (${paper.gloss})` : ''}`, [
      `${paper.venue.includes(paper.year) ? paper.venue : `${paper.venue} ${paper.year}`} — ${t(`research.status.${paper.status}`)}`,
      field(glue.authors, paper.authors),
      field(glue.abstract, paper.abstract),
      paper.tags.length > 0 ? field(t('research.pubKw'), paper.tags.join(', ')) : null,
      field('DOI', paper.doi),
    ]);
  }
  add('themes', sectionSource('pubs', locale), glue.themes, research.themes.map(({ title, text }) => field(title, text)));

  for (const service of home.services) {
    add(`service-${service.id}`, sectionSource('services', locale), `${t('common.nav.services')}${sep}${service.title}`, [
      service.text,
      ...service.items,
      service.proof ? `${t('home.examples')} ${service.proof}` : null,
    ]);
  }

  const titles = new Map(projects.map((project) => [project.slug, project.title]));
  for (const category of home.skillCategories) {
    add(
      `skills-${category.id}`,
      sectionSource('competences', locale),
      `${t('home.skillsTitle')} — ${category.title}`,
      category.items.map(({ name, usedIn }) => {
        const used = (usedIn ?? []).flatMap((slug) => titles.get(slug) ?? []);
        return used.length > 0 ? `${name} (${lowerFirst(t('home.usedIn'))} ${used.join(', ')})` : name;
      }),
    );
  }

  return chunks;
}
