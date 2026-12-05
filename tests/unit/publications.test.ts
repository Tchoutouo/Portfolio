import { describe, expect, it } from 'vitest';
import { getPublications } from '@/lib/content/resolve';
import { filterPublications, readHref, visiblePubFilters } from '@/lib/publications';

const prod = getPublications('fr', false).publications;
const dev = getPublications('fr', true).publications;

describe('filterPublications', () => {
  it('« Tous » garde les articles, dans l’ordre du contenu', () => {
    expect(filterPublications(prod, 'all').map((p) => p.id)).toEqual(['egc-2027', 'pfia-2026']);
  });

  it('un statut ne garde que ses articles', () => {
    expect(filterPublications(prod, 'published').map((p) => p.id)).toEqual(['pfia-2026']);
    expect(filterPublications(prod, 'accepted').map((p) => p.id)).toEqual(['egc-2027']);
    expect(filterPublications(prod, 'preparation')).toEqual([]);
  });
});

describe('visiblePubFilters', () => {
  it('en production : Tous, Publiés, Acceptés ; « En préparation » part avec son article', () => {
    expect(visiblePubFilters(prod)).toEqual(['all', 'published', 'accepted']);
  });

  it('en développement, les quatre filtres, dans l’ordre de la maquette', () => {
    expect(visiblePubFilters(dev)).toEqual(['all', 'published', 'accepted', 'preparation']);
  });

  it('sans article, aucun filtre', () => {
    expect(visiblePubFilters([])).toEqual([]);
  });
});

describe('readHref', () => {
  it('un DOI donne son adresse doi.org', () => {
    expect(readHref({ doi: '10.1145/3292500.3330701' })).toBe('https://doi.org/10.1145/3292500.3330701');
  });

  it('sans DOI, pas de lien', () => {
    expect(readHref({})).toBeNull();
    expect(prod.map(readHref)).toEqual([null, null]);
  });
});
