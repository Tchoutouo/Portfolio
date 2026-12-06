import { describe, expect, it } from 'vitest';
import { absoluteUrl, articleHref, displayUrl, localePath, neutralPath, ogImagePath, projectHref } from '@/lib/seo/urls';

describe('adresses des pages pour le référencement', () => {
  it('chemin localisé : le slug d’un projet ne change pas, la rubrique se traduit', () => {
    expect(localePath('en', projectHref('solvilo'))).toBe('/en/projects/solvilo');
    expect(localePath('fr', '/a-propos')).toBe('/fr/a-propos');
    expect(localePath('en', articleHref('mon-article'))).toBe('/en/blog/mon-article');
  });

  it('chemin sans langue (x-default) : le chemin français sans son préfixe', () => {
    expect(neutralPath('/')).toBe('/');
    expect(neutralPath('/a-propos')).toBe('/a-propos');
    expect(neutralPath(projectHref('solvilo'))).toBe('/projets/solvilo');
  });

  it('URL absolue sur l’adresse publique du site', () => {
    expect(absoluteUrl('/fr')).toBe('https://yvaltt.com/fr');
  });

  it('image de partage : celle de l’accueil pour les rubriques, une par projet et par article', () => {
    expect(ogImagePath('fr', '/')).toBe('/og/fr');
    expect(ogImagePath('en', '/a-propos')).toBe('/og/en');
    expect(ogImagePath('en', projectHref('solvilo'))).toBe('/og/en/projets/solvilo');
    expect(ogImagePath('fr', articleHref('mon-article'))).toBe('/og/fr/blog/mon-article');
  });

  it('adresse affichée sur les images : l’hôte, puis le chemin', () => {
    expect(displayUrl('/')).toBe('yvaltt.com');
    expect(displayUrl('/fr/projets/solvilo')).toBe('yvaltt.com/fr/projets/solvilo');
  });
});
