import { describe, expect, it } from 'vitest';
import { pageMetadata } from '@/lib/seo/metadata';
import { articleHref, projectHref } from '@/lib/seo/urls';

describe('métadonnées d’une page', () => {
  const solvilo = pageMetadata({ locale: 'en', href: projectHref('solvilo'), name: 'Solvilo', description: 'D' });

  it('titre au format des maquettes et description', () => {
    expect(solvilo.title).toBe('YVALTT — Solvilo');
    expect(solvilo.description).toBe('D');
  });

  it('adresse canonique, hreflang des deux langues et x-default sans préfixe', () => {
    expect(solvilo.alternates).toEqual({
      canonical: 'https://yvaltt.com/en/projects/solvilo',
      languages: {
        fr: 'https://yvaltt.com/fr/projets/solvilo',
        en: 'https://yvaltt.com/en/projects/solvilo',
        'x-default': 'https://yvaltt.com/projets/solvilo',
      },
    });
  });

  it('Open Graph : langue, adresse, titre et image 1200 × 630 de la page', () => {
    expect(solvilo.openGraph).toMatchObject({
      type: 'website',
      siteName: 'YVALTT',
      locale: 'en_US',
      alternateLocale: ['fr_FR'],
      url: 'https://yvaltt.com/en/projects/solvilo',
      title: 'YVALTT — Solvilo',
      description: 'D',
      images: [{ url: 'https://yvaltt.com/og/en/projets/solvilo', width: 1200, height: 630, alt: 'YVALTT — Solvilo', type: 'image/png' }],
    });
  });

  it('Twitter : grande image, la même', () => {
    expect(solvilo.twitter).toMatchObject({
      card: 'summary_large_image',
      title: 'YVALTT — Solvilo',
      description: 'D',
      images: ['https://yvaltt.com/og/en/projets/solvilo'],
    });
  });

  it('accueil : canonique /fr, x-default à la racine, image de l’accueil', () => {
    const home = pageMetadata({ locale: 'fr', href: '/', name: 'Yvan Tchoutouo', description: 'D' });
    expect(home.alternates).toEqual({
      canonical: 'https://yvaltt.com/fr',
      languages: { fr: 'https://yvaltt.com/fr', en: 'https://yvaltt.com/en', 'x-default': 'https://yvaltt.com/' },
    });
    expect(home.openGraph).toMatchObject({ locale: 'fr_FR', images: [{ url: 'https://yvaltt.com/og/fr' }] });
  });

  it('article en français seulement : ni hreflang anglais ni x-default, type article daté', () => {
    const article = pageMetadata({ locale: 'fr', href: articleHref('a'), name: 'T', description: 'E', locales: ['fr'], published: '2026-12-05' });
    expect(article.alternates).toEqual({ canonical: 'https://yvaltt.com/fr/blog/a', languages: { fr: 'https://yvaltt.com/fr/blog/a' } });
    expect(article.openGraph).toMatchObject({
      type: 'article',
      alternateLocale: [],
      publishedTime: '2026-12-05',
      authors: ['https://yvaltt.com/fr/a-propos'],
      images: [{ url: 'https://yvaltt.com/og/fr/blog/a' }],
    });
  });

  it('sans description : aucune balise de description', () => {
    const page = pageMetadata({ locale: 'fr', href: '/blog', name: 'Blog', description: null });
    expect(page).not.toHaveProperty('description');
    expect(page.openGraph).not.toHaveProperty('description');
    expect(page.twitter).not.toHaveProperty('description');
  });
});
