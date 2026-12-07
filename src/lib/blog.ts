import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { compileMDX } from 'next-mdx-remote/rsc';
import type { ReactElement } from 'react';
import { z } from '@/lib/zod';
import { articleComponents } from '@/components/blog/mdx-components';
import type { Locale } from '@/i18n/routing';
import { SHOW_PLACEHOLDERS } from '@/lib/content/missing';
import { blogThemeSchema, type BlogTheme } from '@/lib/content/schemas';

/**
 * Blog : un article par fichier, content/blog/{fr,en}/<slug>.mdx, sous le même slug dans les
 * deux langues. Un brouillon (draft: true) n'existe qu'avec SHOW_PLACEHOLDERS : il n'est ni
 * listé ni construit en production.
 */
const BLOG_DIR = path.join(process.cwd(), 'content', 'blog');
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const WORDS_PER_MINUTE = 220;

/** En-tête d'un article. Une clé inconnue échoue : « drafts: true » ne publie pas un brouillon. */
export const articleFrontmatterSchema = z.strictObject({
  title: z.string().trim().min(1),
  excerpt: z.string().trim().min(1),
  // YAML lit une date non citée (2026-12-05) comme un objet Date.
  date: z.preprocess((value) => (value instanceof Date ? value.toISOString().slice(0, 10) : value), z.iso.date()),
  theme: blogThemeSchema,
  draft: z.boolean().default(false),
});

export type ArticleMeta = {
  slug: string;
  title: string;
  excerpt: string;
  /** Date de publication, AAAA-MM-JJ. */
  date: string;
  theme: BlogTheme;
  draft: boolean;
  readingMinutes: number;
};
export type TocEntry = { id: string; label: string };
export type Article = { meta: ArticleMeta; content: ReactElement; toc: TocEntry[] };
type Options = { includeDrafts?: boolean };
type Source = { meta: ArticleMeta; body: string };

export function readingMinutes(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

function readArticle(locale: Locale, file: string): Source {
  const slug = file.slice(0, -'.mdx'.length);
  if (!SLUG.test(slug)) throw new Error(`Article ${locale}/${file} : nom de fichier invalide (minuscules, chiffres, tirets).`);
  const { data, content } = matter(fs.readFileSync(path.join(BLOG_DIR, locale, file), 'utf8'));
  const header = articleFrontmatterSchema.safeParse(data);
  if (!header.success) throw new Error(`Article ${locale}/${file} : en-tête invalide.\n${z.prettifyError(header.error)}`);
  return { meta: { slug, ...header.data, readingMinutes: readingMinutes(content) }, body: content };
}

/** Les articles d'une langue, du plus récent au plus ancien. */
function readArticles(locale: Locale, includeDrafts: boolean): Source[] {
  const dir = path.join(BLOG_DIR, locale);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => readArticle(locale, file))
    .filter(({ meta }) => includeDrafts || !meta.draft)
    .sort((a, b) => b.meta.date.localeCompare(a.meta.date) || a.meta.slug.localeCompare(b.meta.slug));
}

export function listArticles(locale: Locale, { includeDrafts = SHOW_PLACEHOLDERS }: Options = {}): ArticleMeta[] {
  return readArticles(locale, includeDrafts).map(({ meta }) => meta);
}

/** « 5 décembre 2026 », « December 5, 2026 » : la date est lue en UTC, sans décalage horaire. */
export function formatArticleDate(locale: Locale, date: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
}

export async function getArticle(locale: Locale, slug: string, { includeDrafts = SHOW_PLACEHOLDERS }: Options = {}): Promise<Article | null> {
  // Seul un article listé est lu : aucun chemin n'est construit à partir de l'adresse.
  const source = readArticles(locale, includeDrafts).find(({ meta }) => meta.slug === slug);
  if (!source) return null;
  const messages = (await import(`../../messages/${locale}.json`)).default as { article: { artNoteT: string } };
  const toc: TocEntry[] = [];
  const { content } = await compileMDX({
    source: source.body,
    components: articleComponents({ takeaway: messages.article.artNoteT }),
    options: { mdxOptions: { remarkPlugins: [[remarkToc, toc]] } },
  });
  return { meta: source.meta, content, toc };
}

/** Ancre d'un titre : minuscules sans accents, mots joints par des tirets. */
function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

type MdNode = { type: string; depth?: number; value?: string; children?: MdNode[]; data?: { hProperties?: Record<string, unknown> } };

function textOf(node: MdNode): string {
  return typeof node.value === 'string' ? node.value : (node.children ?? []).map(textOf).join('');
}

/** Plugin remark : une ancre pour chaque titre de niveau 2, recueillie dans le sommaire. */
function remarkToc(toc: TocEntry[]) {
  return (tree: MdNode) => {
    const used = new Map<string, number>();
    const visit = (node: MdNode) => {
      if (node.type === 'heading' && node.depth === 2) {
        const label = textOf(node).trim();
        const base = slugify(label) || 'section';
        const count = (used.get(base) ?? 0) + 1;
        used.set(base, count);
        const id = count === 1 ? base : `${base}-${count}`;
        node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id } };
        toc.push({ id, label });
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}
