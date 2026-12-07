import { z } from '@/lib/zod';
import { ICON_NAMES } from '@/lib/icons';
import { isMissing, type Missing } from './missing';

export const missingSchema: z.ZodType<Missing> = z.object({
  kind: z.literal('missing'),
  placeholder: z.string().min(1),
});

/** Un texte connu (non vide) ou une valeur manquante. */
export const textSchema = z.union([z.string().min(1), missingSchema]);

/**
 * Un texte, ou une phrase en fragments dont au moins un manque : sans fragment manquant,
 * on écrit un texte simple. C'est ce qui distingue une phrase d'une liste de mots-clés.
 */
export const richTextSchema = z.union([
  textSchema,
  z.array(textSchema).min(1).refine((parts) => parts.some((part) => isMissing(part)), {
    message: 'Une phrase en fragments contient au moins un fragment manquant.',
  }),
]);

/** Une valeur dans chacune des deux langues du site. */
export function localized<T extends z.ZodType>(schema: T) {
  return z.object({ fr: schema, en: schema });
}

/** Les champs d'une entité dans chaque langue, à côté de ses champs communs. */
function withLocales<S extends z.ZodRawShape, L extends z.ZodType>(shared: S, locale: L) {
  return z.object({ ...shared, fr: locale, en: locale });
}

const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/);
const slug = z.string().regex(/^[a-z0-9-]+$/);
const url = z.url();

/** Un logo ou pictogramme du sprite public/icons.svg. */
export const iconNameSchema = z.enum(ICON_NAMES);

// ---------- éléments communs ----------

/** Une technologie : logo du sprite, monogramme (« LG ») ou simple pastille. */
export const stackItemSchema = z.object({
  label: z.union([z.string().min(1), localized(z.string().min(1))]),
  icon: iconNameSchema.optional(),
  monogram: z.string().optional(),
  pill: z.boolean().optional(),
});
export type StackItem = z.infer<typeof stackItemSchema>;

/** Couleurs des étapes et des nœuds d'architecture (maquette CaseStudy). */
export const toneSchema = z.enum(['plain', 'data', 'ai', 'app']);
export type Tone = z.infer<typeof toneSchema>;

// ---------- profil et accueil ----------

export const profileSchema = z.object({
  name: z.string(),
  shortName: z.string(),
  contactEmail: z.email(),
  proEmail: textSchema,
  /** Le nom du pays vient des messages (contact.vn, contact.cm). */
  phones: z.array(z.object({ display: z.string(), href: z.string().startsWith('tel:'), country: z.enum(['vn', 'cm']) })),
  linkedin: z.object({ label: z.string(), href: url }),
  github: z.object({ label: z.string(), href: url }),
  scholar: textSchema,
  cv: localized(textSchema),
  timeZone: z.string(),
});
export type Profile = z.infer<typeof profileSchema>;

export const statSchema = z.object({
  key: z.enum(['years', 'projects', 'papers']),
  value: z.number().int().positive(),
  plus: z.boolean(),
});
export type Stat = z.infer<typeof statSchema>;

// ---------- projets et études de cas ----------

export const projectCategorySchema = z.enum(['ia', 'saas', 'web', 'data']);
export type ProjectCategory = z.infer<typeof projectCategorySchema>;

export const projectLinkSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('caseStudy') }),
  z.object({ kind: z.enum(['site', 'code', 'codeBack', 'codeFront']), href: url }),
]);
export type ProjectLink = z.infer<typeof projectLinkSchema>;

export const projectCoverSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('image'), image: z.enum(['kagoo', 'solvilo']) }),
  z.object({ type: z.literal('motif'), motif: z.enum(['graph', 'blocks', 'vision']), transform: z.string() }),
]);
export type ProjectCover = z.infer<typeof projectCoverSchema>;

export const projectSchema = withLocales(
  {
    slug,
    key: z.string(),
    category: projectCategorySchema,
    accent: hex,
    team: z.boolean(),
    cover: projectCoverSchema,
    ribbonTone: z.enum(['orange', 'lime']).optional(),
    featured: z.object({ order: z.number().int().nonnegative(), span: z.union([z.literal(1), z.literal(2)]) }).optional(),
    stack: z.array(stackItemSchema).min(1),
    links: z.array(projectLinkSchema),
  },
  z.object({
    title: z.string().min(1),
    kind: textSchema,
    summary: richTextSchema,
    role: textSchema,
    metric: textSchema,
    metricLabel: textSchema,
    ribbon: z.string().optional(),
  }),
);
export type Project = z.infer<typeof projectSchema>;

export const caseStudySlugSchema = z.enum(['kg-builder', 'goo-ai', 'solvilo']);

export const caseStudySchema = withLocales(
  {
    slug: caseStudySlugSchema,
    next: caseStudySlugSchema,
    links: z.array(z.object({ kind: z.enum(['code', 'site']), href: url })),
  },
  z.object({
    kind: z.string(),
    lede: z.string(),
    archNote: richTextSchema,
    metric: z.string(),
    metricLabel: z.string(),
    context: richTextSchema,
    problem: richTextSchema,
    results: richTextSchema,
    learn: richTextSchema,
    facts: z.array(z.object({ label: z.string(), value: textSchema, emphasis: z.boolean() })),
    arch: z.array(z.array(z.object({ label: z.string(), sub: textSchema, tone: toneSchema })).min(1)),
    steps: z.array(z.object({ title: z.string(), text: richTextSchema, tone: toneSchema })),
    table: z
      .object({ caption: z.string(), rows: z.array(z.object({ model: z.string(), value: textSchema })) })
      .optional(),
  }),
);
export type CaseStudy = z.infer<typeof caseStudySchema>;

// ---------- parcours, formations et publications ----------

export const timelineEntrySchema = withLocales(
  { id: slug },
  z.object({ date: textSchema, title: z.string(), org: z.string(), text: richTextSchema, tags: z.array(z.string()) }),
);
export type TimelineEntry = z.infer<typeof timelineEntrySchema>;

export const educationSchema = withLocales(
  { id: slug, status: z.enum(['done', 'ongoing', 'year']) },
  z.object({
    title: z.string(),
    school: z.string(),
    place: richTextSchema,
    statusLabel: z.string(),
    note: z.string().optional(),
  }),
);
export type Education = z.infer<typeof educationSchema>;

export const publicationSchema = withLocales(
  {
    id: slug,
    status: z.enum(['published', 'accepted', 'preparation']),
    /** DOI sans préfixe (10.xxxx/…). Sans DOI, le bouton affiche « Bientôt disponible ». */
    doi: z.string().optional(),
    /** Référence complète : tant qu'un champ manque (auteurs…), « Citer » reste masqué. */
    bibtex: textSchema,
  },
  z.object({
    year: z.string(),
    venue: z.string(),
    title: textSchema,
    gloss: z.string().optional(),
    authors: richTextSchema,
    abstract: richTextSchema,
    tags: z.array(z.string()),
  }),
);
export type Publication = z.infer<typeof publicationSchema>;

export const researchThemeSchema = withLocales({ color: hex }, z.object({ title: z.string(), text: z.string() }));
export type ResearchTheme = z.infer<typeof researchThemeSchema>;

// ---------- services, compétences et graphe ----------

export const serviceSchema = withLocales(
  { id: z.string(), icon: iconNameSchema, logos: z.array(stackItemSchema) },
  z.object({ title: z.string(), text: z.string(), items: z.array(z.string()), proof: z.string().optional() }),
);
export type Service = z.infer<typeof serviceSchema>;

export const skillCategorySchema = z.object({
  id: slug,
  fr: z.object({ title: z.string() }),
  en: z.object({ title: z.string() }),
  items: z.array(
    z.object({
      name: z.string(),
      icon: iconNameSchema.optional(),
      monogram: z.string().optional(),
      /** Slugs des projets du portfolio qui utilisent la compétence (anneau orange). */
      usedIn: z.array(slug).optional(),
    }),
  ),
});
export type SkillCategory = z.infer<typeof skillCategorySchema>;

export const skillBranchSchema = z.object({
  fr: z.object({ label: z.string() }),
  en: z.object({ label: z.string() }),
  categories: z.array(slug),
});
export type SkillBranch = z.infer<typeof skillBranchSchema>;

export const iconColorsSchema = z.record(z.string(), z.object({ dark: hex, light: hex }));
export type IconColors = z.infer<typeof iconColorsSchema>;

export const graphNodeSchema = z.object({
  id: z.string(),
  type: z.enum(['domain', 'project', 'tech']),
  x: z.number().min(0).max(1000),
  y: z.number().min(0).max(620),
  project: slug.optional(),
  icon: iconNameSchema.optional(),
  monogram: z.string().optional(),
  fr: z.object({ label: z.string(), desc: z.string().optional() }),
  en: z.object({ label: z.string(), desc: z.string().optional() }),
});
export type GraphNode = z.infer<typeof graphNodeSchema>;

export const graphEdgeSchema = z.tuple([z.string(), z.string()]);
export type GraphEdge = z.infer<typeof graphEdgeSchema>;

// ---------- blog ----------

export const blogThemeSchema = z.enum(['genai', 'agents', 'research', 'dev', 'teaching']);
export type BlogTheme = z.infer<typeof blogThemeSchema>;

/** Cartes d'emplacement du blog (maquette), visibles seulement avec SHOW_PLACEHOLDERS. */
export const blogPlaceholderSchema = z.object({
  theme: blogThemeSchema,
  fr: z.object({ title: textSchema, excerpt: textSchema, meta: textSchema }),
  en: z.object({ title: textSchema, excerpt: textSchema, meta: textSchema }),
});
export type BlogPlaceholder = z.infer<typeof blogPlaceholderSchema>;

// ---------- ensemble ----------

export const contentSchema = z.object({
  profile: profileSchema,
  stats: z.array(statSchema).length(3),
  /** « Quelques autres projets » de l'accueil, par slug. */
  otherProjects: z.array(slug),
  projects: z.array(projectSchema),
  caseStudies: z.array(caseStudySchema),
  research: z.array(timelineEntrySchema),
  experience: z.array(timelineEntrySchema),
  education: z.array(educationSchema),
  publications: z.array(publicationSchema),
  researchThemes: z.array(researchThemeSchema),
  services: z.array(serviceSchema),
  skillCategories: z.array(skillCategorySchema),
  skillBranches: z.array(skillBranchSchema),
  iconColors: iconColorsSchema,
  graphNodes: z.array(graphNodeSchema),
  graphEdges: z.array(graphEdgeSchema),
  blogThemeColors: z.record(blogThemeSchema, hex),
  blogFeatured: blogPlaceholderSchema,
  blogPlaceholders: z.array(blogPlaceholderSchema),
});
export type Content = z.infer<typeof contentSchema>;
