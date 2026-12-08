import { describe, expect, it } from 'vitest';
import { answerFromKb, sectionSource } from '@/lib/assistant/kb';
import en from '../../messages/en.json';
import fr from '../../messages/fr.json';

const PLACEHOLDER = /\[[^\]\n]{1,80}\]/;

/** Suggestion du panneau → début de la réponse et adresse de la source, en français puis en anglais. */
const SUGGESTIONS = [
  ['skills', 'Yvan est ingénieur logiciel et IA', '/fr#competences', 'Yvan is a software and AI engineer', '/en#competences'],
  ['solvilo', 'Solvilo est une plateforme', '/fr/projets/solvilo', 'Solvilo is an AI-assisted', '/en/projects/solvilo'],
  ['publications', 'Un article publié à PFIA 2026', '/fr/recherche', 'One paper published at PFIA 2026', '/en/research'],
  // Le formulaire de contact d'À propos : l'accueil n'a pas de section #contact (son bloc est #travailler).
  ['available', 'Oui, Yvan est disponible', '/fr/a-propos#contact', 'Yes, Yvan is available', '/en/about#contact'],
  ['contact', 'Le plus simple est le formulaire', '/fr/a-propos#contact', 'The easiest way is the contact form', '/en/about#contact'],
] as const;

describe('réponses de démonstration (AI_KB de la maquette)', () => {
  for (const [key, frStart, frHref, enStart, enHref] of SUGGESTIONS) {
    it(`suggestion « ${key} » : la bonne réponse et sa source, dans chaque langue`, () => {
      const frAnswer = answerFromKb(fr.assistant.suggestions[key], 'fr');
      const enAnswer = answerFromKb(en.assistant.suggestions[key], 'en');
      expect(frAnswer.text.startsWith(frStart)).toBe(true);
      expect(enAnswer.text.startsWith(enStart)).toBe(true);
      expect(frAnswer.sources.map((source) => source.href)).toEqual([frHref]);
      expect(enAnswer.sources.map((source) => source.href)).toEqual([enHref]);
    });
  }

  it('contact : l’adresse du profil, pas contact@yvaltt.com tant que l’adresse pro manque', () => {
    for (const locale of ['fr', 'en'] as const) {
      const { text } = answerFromKb(locale === 'fr' ? 'Comment le contacter ?' : 'How to contact him?', locale);
      expect(text).toContain('yvantchoutouo13@gmail.com');
      expect(text).not.toContain('contact@yvaltt.com');
    }
  });

  it('question hors sujet : la réponse « pas dans le portfolio », avec le contact', () => {
    expect(answerFromKb('Quelle est la capitale du Pérou ?', 'fr')).toEqual({
      text: 'Je n’ai pas cette information dans le portfolio. Le mieux est d’écrire directement à Yvan avec le formulaire de contact.'.replaceAll('’', "'"),
      sources: [{ label: 'Contact', href: '/fr/a-propos#contact' }],
    });
    expect(answerFromKb('What is the capital of Peru?', 'en').text).toBe(
      'I do not have that information in the portfolio. The best option is to write to Yvan directly with the contact form.',
    );
  });

  it('chaque entrée répond sans emplacement de contenu manquant', () => {
    const questions = [
      'Ses compétences ?', 'Solvilo ?', 'Et Kagoo ?', 'Ses publications ?', 'Est-il disponible ?',
      'Son e-mail ?', 'Donne-t-il des cours ?', 'Combien d’années d’expérience ?', 'Quel diplôme ?',
    ];
    const texts = new Set(questions.map((question) => answerFromKb(question, 'fr').text));
    expect(texts.size).toBe(questions.length);
    for (const text of texts) expect(text).not.toMatch(PLACEHOLDER);
  });

  it('sources de section : libellé et adresse dans la langue', () => {
    expect(sectionSource('parcours', 'en')).toEqual({ label: 'Career', href: '/en/about#parcours' });
    expect(sectionSource('formations', 'fr')).toEqual({ label: 'Formations', href: '/fr/a-propos#formations' });
    expect(sectionSource('goo', 'en')).toEqual({ label: 'GOO AI', href: '/en/projects/goo-ai' });
    expect(sectionSource('services', 'fr')).toEqual({ label: 'Services', href: '/fr#services' });
  });
});
