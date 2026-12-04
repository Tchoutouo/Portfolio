import { describe, expect, it } from 'vitest';
import { collectMissing, isMissing, known, missing, show } from '@/lib/content/missing';
import { richTextSchema, textSchema } from '@/lib/content/schemas';

const m = missing('[à préciser]');

describe('show', () => {
  it('rend une valeur connue telle quelle', () => {
    expect(show('Laravel', false)).toBe('Laravel');
  });

  it('montre l’emplacement en développement et le masque en production', () => {
    expect(show(m, true)).toBe('[à préciser]');
    expect(show(m, false)).toBeNull();
    expect(show(undefined, true)).toBeNull();
  });

  it('retire d’une phrase les fragments manquants en production', () => {
    expect(show(['Mise en ligne.', missing('[Infrastructure à préciser.]')], false)).toBe('Mise en ligne.');
    expect(show(['Mise en ligne.', missing('[Infrastructure à préciser.]')], true)).toBe(
      'Mise en ligne. [Infrastructure à préciser.]',
    );
  });

  it('garde le séparateur avec le fragment manquant qu’il précède', () => {
    const authors = ['Yvan Tchoutouo (co-auteur)', missing('· [autres auteurs]')];
    expect(show(authors, true)).toBe('Yvan Tchoutouo (co-auteur) · [autres auteurs]');
    expect(show(authors, false)).toBe('Yvan Tchoutouo (co-auteur)');
  });

  it('masque une phrase dont tous les fragments manquent', () => {
    expect(show([missing('[a]'), missing('[b]')], false)).toBeNull();
  });
});

describe('collectMissing', () => {
  it('donne le chemin de chaque valeur manquante', () => {
    expect(collectMissing({ fr: { role: m, tags: ['x', m] } })).toEqual([
      { path: 'fr.role', placeholder: '[à préciser]' },
      { path: 'fr.tags.1', placeholder: '[à préciser]' },
    ]);
  });

  it('nomme un élément de liste par son slug quand il en a un', () => {
    const projects = [
      { slug: 'kagoo-os', fr: { role: 'Architecte' } },
      { slug: 'utecq-academy', fr: { role: m } },
    ];
    expect(collectMissing(projects, 'projects')).toEqual([
      { path: 'projects.utecq-academy.fr.role', placeholder: '[à préciser]' },
    ]);
  });
});

describe('schémas de texte', () => {
  it('acceptent un texte ou une valeur manquante, pas une chaîne vide', () => {
    expect(textSchema.safeParse('Laravel').success).toBe(true);
    expect(textSchema.safeParse(m).success).toBe(true);
    expect(textSchema.safeParse('').success).toBe(false);
    expect(isMissing(textSchema.parse(m))).toBe(true);
  });

  it('acceptent une phrase faite de fragments, jamais vide', () => {
    expect(richTextSchema.safeParse(['Mise en ligne.', m]).success).toBe(true);
    expect(richTextSchema.safeParse([]).success).toBe(false);
  });

  it('refusent une phrase en fragments sans fragment manquant : c’est alors un texte simple', () => {
    expect(richTextSchema.safeParse(['GraphRAG', 'Clustering']).success).toBe(false);
  });
});

describe('known', () => {
  it('ne garde qu’une valeur réelle : ni null, ni emplacement affiché en développement', () => {
    expect(known('https://github.com/Tchoutouo')).toBe('https://github.com/Tchoutouo');
    expect(known(null)).toBeNull();
    expect(known('[Lien Google Scholar à préciser]')).toBeNull();
  });
});
