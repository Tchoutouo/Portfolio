import { describe, expect, it } from 'vitest';
import { buildChunks } from '@/lib/assistant/chunks';
import { getCaseStudy, getProfile } from '@/lib/content/resolve';

const PLACEHOLDER = /\[[^\]\n]{1,80}\]/;
const FAMILIES = ['intro', 'stats', 'bio', 'contact', 'exp-', 'research-', 'edu-', 'project-', 'study-', 'pub-', 'themes', 'service-', 'skills-'];

describe('extraits du contenu pour l’assistant', () => {
  for (const locale of ['fr', 'en'] as const) {
    describe(locale, () => {
      const chunks = buildChunks(locale);

      it('identifiants uniques, au moins un extrait par famille', () => {
        const ids = chunks.map((chunk) => chunk.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const family of FAMILIES) {
          expect(ids.some((id) => id === family || (family.endsWith('-') && id.startsWith(family))), family).toBe(true);
        }
      });

      it('textes propres : ni vide, ni emplacement, ni balise, ni accolade, 2000 caractères au plus', () => {
        for (const chunk of chunks) {
          expect(chunk.locale).toBe(locale);
          expect(chunk.text.trim(), chunk.id).not.toBe('');
          expect(chunk.text, chunk.id).not.toMatch(PLACEHOLDER);
          expect(chunk.text, chunk.id).not.toMatch(/<\/?[a-z][^>]*>|[{}]/i);
          expect(chunk.text.length, chunk.id).toBeLessThanOrEqual(2000);
        }
      });

      it('sources : un libellé et un chemin du site dans la langue', () => {
        for (const { id, source } of chunks) {
          expect(source.label.trim(), id).not.toBe('');
          expect(source.href, id).toMatch(new RegExp(`^/${locale}(/|#|$)`));
        }
      });

      it('contact : l’adresse du profil ; aucun numéro de téléphone dans aucun extrait', () => {
        expect(chunks.find((chunk) => chunk.id === 'contact')?.text).toContain('yvantchoutouo13@gmail.com');
        const phones = getProfile(locale, false).phones.flatMap(({ display, href }) => [display, href.slice('tel:'.length)]);
        expect(phones.length).toBeGreaterThan(0);
        for (const chunk of chunks) for (const phone of phones) expect(chunk.text, chunk.id).not.toContain(phone);
      });
    });
  }

  it('Solvilo : la pile technique, et la page du projet dans chaque langue', () => {
    const solvilo = (locale: 'fr' | 'en') => buildChunks(locale).find((chunk) => chunk.id === 'project-solvilo');
    expect(solvilo('en')?.text).toContain('Spring Boot');
    expect(solvilo('en')?.source).toEqual({ label: 'Solvilo', href: '/en/projects/solvilo' });
    expect(solvilo('fr')?.source.href).toBe('/fr/projets/solvilo');
  });

  it('étude de cas : une partie par texte connu ; une partie manquante en production n’a pas d’extrait', () => {
    const ids = buildChunks('fr').map((chunk) => chunk.id);
    for (const slug of ['kg-builder', 'goo-ai', 'solvilo']) {
      for (const part of ['context', 'arch', 'results', 'facts']) expect(ids).toContain(`study-${slug}-${part}`);
    }
    expect(getCaseStudy('fr', 'kg-builder', false)?.problem).toBeNull();
    expect(ids).not.toContain('study-kg-builder-problem');
  });

  it('publication : l’année n’est pas répétée quand le lieu la contient déjà', () => {
    const egc = buildChunks('fr').find((chunk) => chunk.id === 'pub-egc-2027')?.text ?? '';
    expect(egc.match(/2027/g)).toHaveLength(1);
  });

  it('service : les prestations, puis les projets en exemple sous le libellé du site', () => {
    const ai = buildChunks('fr').find((chunk) => chunk.id === 'service-ai')?.text.split('\n') ?? [];
    expect(ai).toContain('RAG et recherche sémantique');
    expect(ai.at(-1)).toMatch(/^Exemples\s?: Solvilo/);
  });

  it('les deux langues ont les mêmes extraits', () => {
    expect(buildChunks('en').map((chunk) => chunk.id)).toEqual(buildChunks('fr').map((chunk) => chunk.id));
  });
});
