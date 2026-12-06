import { describe, expect, it } from 'vitest';
import { createEventParser, encodeEvent, type AssistantEvent } from '@/lib/assistant/protocol';

const events: AssistantEvent[] = [
  { type: 'delta', text: 'Bonjour « Yvan »\nsur deux lignes' },
  { type: 'sources', sources: [{ label: 'Solvilo', href: '/fr/projets/solvilo' }] },
  { type: 'error', code: 'timeout' },
  { type: 'done' },
];

describe('protocole NDJSON de l’assistant', () => {
  it('un événement par ligne, relu à l’identique, même avec un saut de ligne dans le texte', () => {
    const raw = events.map(encodeEvent).join('');
    expect(raw.split('\n')).toHaveLength(events.length + 1);
    const parser = createEventParser();
    expect([...parser.push(raw), ...parser.end()]).toEqual(events);
  });

  it('un événement coupé en deux morceaux ne sort qu’une fois complet', () => {
    const line = encodeEvent(events[1]);
    const parser = createEventParser();
    expect(parser.push(line.slice(0, 10))).toEqual([]);
    expect(parser.push(line.slice(10))).toEqual([events[1]]);
  });

  it('lignes vides, illisibles ou inconnues ignorées ; la dernière ligne sans saut sort à la fin', () => {
    const parser = createEventParser();
    expect(parser.push('\n{pas du json}\n{"type":"inconnu"}\n{"type":"delta"}\n{"type":"error","code":"autre"}\n')).toEqual([]);
    expect(parser.push('{"type":"done"}')).toEqual([]);
    expect(parser.end()).toEqual([{ type: 'done' }]);
  });

  it('une source qui sort du site est refusée (le widget en fait un lien)', () => {
    const parser = createEventParser();
    const line = (href: string) => `${JSON.stringify({ type: 'sources', sources: [{ label: 'x', href }] })}\n`;
    expect(parser.push(line('javascript:alert(1)') + line('//evil.example/x') + line('https://evil.example'))).toEqual([]);
    expect(parser.push(line('/fr#contact'))).toEqual([{ type: 'sources', sources: [{ label: 'x', href: '/fr#contact' }] }]);
  });
});
