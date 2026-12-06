import { describe, expect, it } from 'vitest';
import type { ArticleMeta } from '@/lib/blog';
import { getProfile, getPublications } from '@/lib/content/resolve';
import { blogPostingJsonLd, breadcrumbJsonLd, jsonLdString, PERSON_ID, personJsonLd, scholarlyArticlesJsonLd } from '@/lib/seo/jsonld';
import { projectHref } from '@/lib/seo/urls';

const profile = getProfile('fr', false);
const author = { '@type': 'Person', '@id': 'https://yvaltt.com/#person', name: 'Yvan Tchoutouo', url: 'https://yvaltt.com/' };

describe('données structurées (JSON-LD)', () => {
  it('un titre qui contient </script> ne ferme pas la balise, et se relit à l’identique', () => {
    const raw = jsonLdString({ headline: '</script><script>alert(1)</script>' });
    expect(raw).not.toContain('</script>');
    expect(raw).not.toContain('<');
    expect(JSON.parse(raw).headline).toBe('</script><script>alert(1)</script>');
  });

  it('Person : nom complet, nom d’usage, métier, photo et profils connus', () => {
    const person = personJsonLd({ profile, role: 'Ingénieur logiciel et IA', image: 'https://yvaltt.com/p.jpg' });
    expect(PERSON_ID).toBe('https://yvaltt.com/#person');
    expect(person).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Person',
      '@id': 'https://yvaltt.com/#person',
      name: 'Yvan Valdes Tchoutouo Tcheunjio',
      alternateName: 'Yvan Tchoutouo',
      jobTitle: 'Ingénieur logiciel et IA',
      url: 'https://yvaltt.com/',
      image: 'https://yvaltt.com/p.jpg',
      // Google Scholar manque encore : il n'apparaît pas.
      sameAs: ['https://www.linkedin.com/in/valdes-tchoutouo-337b861b0/', 'https://github.com/Tchoutouo'],
    });
  });

  it('fil d’Ariane : YVALTT (l’accueil de la langue), puis les pages, avec leurs adresses', () => {
    const crumbs = breadcrumbJsonLd('en', [
      { name: 'Projects', href: '/projets' },
      { name: 'Solvilo', href: projectHref('solvilo') },
    ]);
    expect(crumbs).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'YVALTT', item: 'https://yvaltt.com/en' },
        { '@type': 'ListItem', position: 2, name: 'Projects', item: 'https://yvaltt.com/en/projects' },
        { '@type': 'ListItem', position: 3, name: 'Solvilo', item: 'https://yvaltt.com/en/projects/solvilo' },
      ],
    });
  });

  it('publications : les deux articles titrés, datés seulement une fois publiés', () => {
    const papers = scholarlyArticlesJsonLd(getPublications('fr', false).publications, profile);
    expect(papers).toHaveLength(2);
    const [egc, pfia] = papers;
    expect(egc).toMatchObject({ '@type': 'ScholarlyArticle', author, keywords: 'GraphRAG, Clustering, Analyse de survie, Santé' });
    expect(egc).not.toHaveProperty('datePublished');
    expect(String(egc?.headline)).toMatch(/^GraphRAG Hybride pour le Cancer du Sein/);
    expect(pfia).toMatchObject({ '@type': 'ScholarlyArticle', datePublished: '2026', author });
    expect(JSON.stringify(papers)).not.toMatch(/\[[^\]\n"]{1,80}\]/);
  });

  it('article de blog : titre, chapeau, date, langue, adresse et image de partage', () => {
    const meta: ArticleMeta = { slug: 'a', title: 'T', excerpt: 'E', date: '2026-12-05', theme: 'agents', draft: false, readingMinutes: 3 };
    expect(blogPostingJsonLd({ meta, locale: 'en', profile: getProfile('en', false) })).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: 'T',
      description: 'E',
      datePublished: '2026-12-05',
      inLanguage: 'en',
      url: 'https://yvaltt.com/en/blog/a',
      mainEntityOfPage: 'https://yvaltt.com/en/blog/a',
      image: 'https://yvaltt.com/og/en/blog/a',
      author,
    });
  });
});
