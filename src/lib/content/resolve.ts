import 'server-only';
import { content } from '@content/index';
import type { Locale } from '@/i18n/routing';
import { isMissing, show, SHOW_PLACEHOLDERS, type Missing } from './missing';
import type { BlogPlaceholder, BlogTheme, CaseStudy, Education, Profile, Project, Publication, TimelineEntry } from './schemas';

type Plain = string | number | boolean | null | undefined;

/**
 * Ce qu'une page reçoit d'un contenu, dans une langue :
 * - les champs `fr` / `en` sont remplacés par ceux de la langue, au même niveau que les champs communs ;
 * - chaque valeur manquante devient `null` en production, son emplacement en développement ;
 * - une phrase en fragments devient une seule chaîne (ou `null`).
 */
export type View<T> = T extends Missing
  ? string | null
  : T extends Plain
    ? T
    : T extends readonly (infer U)[]
      ? Missing extends U
        ? string | null
        : View<U>[]
      : T extends { fr: infer F; en: unknown }
        ? keyof Omit<T, 'fr' | 'en'> extends never
          ? View<F>
          : View<Omit<T, 'fr' | 'en'>> & View<F>
        : T extends object
          ? { [K in keyof T]: View<T[K]> }
          : T;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && !isMissing(value);
}

function view(value: unknown, locale: Locale, placeholders: boolean): unknown {
  if (isMissing(value)) return show(value, placeholders);
  if (Array.isArray(value)) {
    // Une liste qui contient un fragment manquant est une phrase (voir richTextSchema).
    if (value.some(isMissing)) return show(value, placeholders);
    return value
      .map((item) => view(item, locale, placeholders))
      .filter((item) => !(isRecord(item) && 'title' in item && item.title === null));
  }
  if (!isRecord(value)) return value;
  const { fr, en, ...shared } = value;
  const own = locale === 'fr' ? fr : en;
  const out = Object.fromEntries(Object.entries(shared).map(([key, item]) => [key, view(item, locale, placeholders)]));
  if (own === undefined) return out;
  const localized = view(own, locale, placeholders);
  if (isRecord(localized)) return { ...out, ...localized };
  if (Object.keys(shared).length > 0) {
    throw new Error('Un contenu traduit avec des champs communs doit traduire un objet.');
  }
  return localized;
}

function resolve<T>(value: T, locale: Locale, placeholders: boolean): View<T> {
  return view(value, locale, placeholders) as View<T>;
}

export type ProjectView = View<Project>;
export type CaseStudyView = View<CaseStudy>;
export type TimelineEntryView = View<TimelineEntry>;
export type EducationView = View<Education>;
export type PublicationView = View<Publication>;
export type ProfileView = View<Profile>;

export function getProjects(locale: Locale, placeholders: boolean = SHOW_PLACEHOLDERS): ProjectView[] {
  return content.projects.map((project) => resolve(project, locale, placeholders));
}

export function getProject(locale: Locale, slug: string, placeholders: boolean = SHOW_PLACEHOLDERS): ProjectView | null {
  const project = content.projects.find((p) => p.slug === slug);
  return project ? resolve(project, locale, placeholders) : null;
}

export function getCaseStudy(locale: Locale, slug: string, placeholders: boolean = SHOW_PLACEHOLDERS): CaseStudyView | null {
  const study = content.caseStudies.find((c) => c.slug === slug);
  return study ? resolve(study, locale, placeholders) : null;
}

/** Page d'un projet : étude de cas complète quand elle existe, sinon page légère. */
export type ProjectPage = { kind: 'full'; project: ProjectView; study: CaseStudyView } | { kind: 'light'; project: ProjectView };

export function getProjectPage(locale: Locale, slug: string, placeholders: boolean = SHOW_PLACEHOLDERS): ProjectPage | null {
  const project = getProject(locale, slug, placeholders);
  if (!project) return null;
  const study = getCaseStudy(locale, slug, placeholders);
  return study ? { kind: 'full', project, study } : { kind: 'light', project };
}

/**
 * Lien « suivant » d'une page de projet : l'étude de cas suivante pour une étude (champ `next`),
 * sinon le projet suivant dans l'ordre de la page Projets, en boucle.
 */
export function nextProject(locale: Locale, slug: string): { slug: string; title: string } | null {
  const projects = content.projects;
  const index = projects.findIndex((project) => project.slug === slug);
  if (index < 0) return null;
  const study = content.caseStudies.find((c) => c.slug === slug);
  const target = study ? study.next : projects[(index + 1) % projects.length].slug;
  const project = getProject(locale, target);
  return project ? { slug: project.slug, title: project.title } : null;
}

export function getCareer(locale: Locale, placeholders: boolean = SHOW_PLACEHOLDERS) {
  return {
    research: resolve(content.research, locale, placeholders),
    experience: resolve(content.experience, locale, placeholders),
    education: resolve(content.education, locale, placeholders),
  };
}

export function getPublications(locale: Locale, placeholders: boolean = SHOW_PLACEHOLDERS) {
  return {
    themes: resolve(content.researchThemes, locale, placeholders),
    publications: resolve(content.publications, locale, placeholders),
  };
}

export function getHome(locale: Locale, placeholders: boolean = SHOW_PLACEHOLDERS) {
  const projects = getProjects(locale, placeholders);
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  return {
    stats: content.stats,
    featured: projects
      .filter((p) => p.featured !== undefined)
      .sort((a, b) => (a.featured?.order ?? 0) - (b.featured?.order ?? 0)),
    otherProjects: content.otherProjects.flatMap((slug) => bySlug.get(slug) ?? []),
    services: resolve(content.services, locale, placeholders),
    skillCategories: resolve(content.skillCategories, locale, placeholders),
    skillBranches: resolve(content.skillBranches, locale, placeholders),
    iconColors: content.iconColors,
    graph: { nodes: resolve(content.graphNodes, locale, placeholders), edges: content.graphEdges },
  };
}

export function getProfile(locale: Locale, placeholders: boolean = SHOW_PLACEHOLDERS): ProfileView {
  return resolve(content.profile, locale, placeholders);
}

export type BlogPlaceholderView = { theme: BlogTheme; title: string; excerpt: string; meta: string };

/**
 * Blog : couleur de chaque thème, et cartes d'emplacement de la maquette (Blog.dc.html), qui
 * n'apparaissent qu'avec les emplacements visibles (spec, contenus manquants).
 */
export function getBlog(locale: Locale, placeholders: boolean = SHOW_PLACEHOLDERS) {
  const card = (placeholder: BlogPlaceholder): BlogPlaceholderView => {
    const view = resolve(placeholder, locale, true);
    return { theme: view.theme, title: view.title ?? '', excerpt: view.excerpt ?? '', meta: view.meta ?? '' };
  };
  return {
    colors: content.blogThemeColors,
    featured: placeholders ? card(content.blogFeatured) : null,
    placeholders: placeholders ? content.blogPlaceholders.map(card) : [],
  };
}
