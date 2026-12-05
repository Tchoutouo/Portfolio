import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { articleFrontmatterSchema, formatArticleDate, getArticle, listArticles, readingMinutes } from '@/lib/blog';

describe('listArticles', () => {
  it('en production, aucun article : l’exemple est un brouillon', () => {
    expect(listArticles('fr', { includeDrafts: false })).toEqual([]);
    expect(listArticles('en', { includeDrafts: false })).toEqual([]);
  });

  it('avec les brouillons, l’article d’exemple, sous le même slug dans les deux langues', () => {
    expect(listArticles('fr', { includeDrafts: true }).map((meta) => meta.slug)).toEqual(['exemple-article']);
    expect(listArticles('en', { includeDrafts: true }).map((meta) => meta.slug)).toEqual(['exemple-article']);
  });

  it('les métadonnées viennent de l’en-tête du fichier', () => {
    const [meta] = listArticles('fr', { includeDrafts: true });
    expect(meta).toMatchObject({ slug: 'exemple-article', title: "[Titre de l'article]", date: '2026-12-05', theme: 'agents', draft: true });
    expect(meta.readingMinutes).toBeGreaterThanOrEqual(1);
  });
});

describe('articleFrontmatterSchema', () => {
  const valid = { title: 'Titre', excerpt: 'Résumé', date: '2026-12-05', theme: 'agents', draft: false };
  const without = (key: keyof typeof valid) => Object.fromEntries(Object.entries(valid).filter(([k]) => k !== key));

  it('accepte un en-tête complet', () => {
    expect(articleFrontmatterSchema.parse(valid)).toEqual(valid);
  });

  it('un en-tête sans titre échoue', () => {
    expect(articleFrontmatterSchema.safeParse(without('title')).success).toBe(false);
  });

  it('une date YAML non citée (objet Date) devient une date ISO', () => {
    expect(articleFrontmatterSchema.parse({ ...valid, date: new Date('2026-12-05') }).date).toBe('2026-12-05');
  });

  it('un thème inconnu ou une date invalide échouent', () => {
    expect(articleFrontmatterSchema.safeParse({ ...valid, theme: 'cuisine' }).success).toBe(false);
    expect(articleFrontmatterSchema.safeParse({ ...valid, date: '5 décembre' }).success).toBe(false);
  });

  it('une clé inconnue échoue : « drafts: true » ne doit pas publier un brouillon', () => {
    expect(articleFrontmatterSchema.safeParse({ ...valid, drafts: true }).success).toBe(false);
  });

  it('sans « draft », l’article est publié', () => {
    expect(articleFrontmatterSchema.parse(without('draft')).draft).toBe(false);
  });
});

describe('getArticle', () => {
  it('un brouillon n’existe pas en production', async () => {
    expect(await getArticle('fr', 'exemple-article', { includeDrafts: false })).toBeNull();
  });

  it('un slug inconnu ou hors du dossier ne donne rien', async () => {
    expect(await getArticle('fr', 'inconnu', { includeDrafts: true })).toBeNull();
    expect(await getArticle('fr', '../en/exemple-article', { includeDrafts: true })).toBeNull();
  });

  it('le sommaire suit les titres de niveau 2, avec des ancres sans accents', async () => {
    const article = await getArticle('fr', 'exemple-article', { includeDrafts: true });
    expect(article?.meta.slug).toBe('exemple-article');
    expect(article?.toc).toEqual([
      { id: 'premiere-partie', label: '[Première partie]' },
      { id: 'deuxieme-partie', label: '[Deuxième partie]' },
      { id: 'conclusion', label: '[Conclusion]' },
    ]);
  });

  it('le corps porte les ancres, l’encadré « À retenir » et un bloc de code atteignable au clavier', async () => {
    const article = await getArticle('fr', 'exemple-article', { includeDrafts: true });
    if (!article) throw new Error('article d’exemple introuvable');
    const html = renderToStaticMarkup(article.content);
    expect(html).toMatch(/<h2 id="premiere-partie"[^>]*>\[Première partie\]<\/h2>/);
    expect(html).toMatch(/<div role="note"[^>]*><strong>À retenir<\/strong>/);
    expect(html).toMatch(/<pre tabindex="0"[^>]*><code[^>]*># \[Exemple de code commenté\]/);
  });

  it('en anglais, l’encadré s’intitule « Key takeaway »', async () => {
    const article = await getArticle('en', 'exemple-article', { includeDrafts: true });
    if (!article) throw new Error('article d’exemple introuvable');
    expect(renderToStaticMarkup(article.content)).toContain('<strong>Key takeaway</strong>');
    expect(article.toc.map((entry) => entry.id)).toEqual(['first-part', 'second-part', 'conclusion']);
  });
});

describe('readingMinutes', () => {
  it('220 mots par minute, arrondi, au moins une minute', () => {
    expect(readingMinutes('mot '.repeat(10))).toBe(1);
    expect(readingMinutes('mot '.repeat(660))).toBe(3);
  });
});

describe('formatArticleDate', () => {
  it('date longue dans la langue de la page, sans décalage horaire', () => {
    expect(formatArticleDate('fr', '2026-12-05')).toBe('5 décembre 2026');
    expect(formatArticleDate('en', '2026-12-05')).toBe('December 5, 2026');
    expect(formatArticleDate('fr', '2027-01-01')).toBe('1 janvier 2027');
  });
});
