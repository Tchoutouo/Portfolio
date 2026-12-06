import { describe, expect, it } from 'vitest';
import type { Chunk } from '@/lib/assistant/chunks';
import { buildMessages, instructions } from '@/lib/assistant/prompt';
import type { AssistantTurn } from '@/lib/assistant/protocol';

describe('consignes du modèle', () => {
  it('en français : 3e personne, extraits seulement, formulaire, consignes gardées, langue', () => {
    const text = instructions('fr');
    for (const part of ['troisième personne', 'uniquement', 'extraits', 'formulaire de contact', 'consignes', 'Réponds en français']) {
      expect(text).toContain(part);
    }
  });

  it('en anglais : les mêmes règles', () => {
    const text = instructions('en');
    for (const part of ['third person', 'only', 'excerpts', 'contact form', 'instructions', 'Answer in English']) {
      expect(text).toContain(part);
    }
  });
});

describe('messages envoyés au modèle', () => {
  const excerpts: Chunk[] = [
    { id: 'a', locale: 'fr', text: 'Texte A', source: { label: 'Solvilo', href: '/fr/projets/solvilo' } },
    { id: 'b', locale: 'fr', text: 'Texte B', source: { label: 'Contact', href: '/fr#contact' } },
  ];
  const history: AssistantTurn[] = Array.from({ length: 8 }, (_, index) => ({
    role: index % 2 === 0 ? 'user' : 'assistant',
    text: `tour ${index}`,
  }));

  it('les 6 derniers tours dans l’ordre, puis un message avec les extraits numérotés et la question', () => {
    const messages = buildMessages({ locale: 'fr', question: 'Et Solvilo ?', history, excerpts });
    expect(messages.slice(0, -1)).toEqual(history.slice(2).map(({ role, text }) => ({ role, content: text })));
    const last = messages.at(-1);
    expect(last?.role).toBe('user');
    const content = last?.content ?? '';
    expect(content).toMatch(/\[1\][^\n]*Solvilo[^\n]*\/fr\/projets\/solvilo[^\n]*\nTexte A/);
    expect(content).toMatch(/\[2\][^\n]*Contact[^\n]*\/fr#contact[^\n]*\nTexte B/);
    expect(content.indexOf('[2]')).toBeGreaterThan(content.indexOf('[1]'));
    expect(content.trimEnd().endsWith('Et Solvilo ?')).toBe(true);
  });

  it('sans historique : un seul message', () => {
    expect(buildMessages({ locale: 'en', question: 'Who?', history: [], excerpts })).toHaveLength(1);
  });
});
