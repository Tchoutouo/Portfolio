import { afterEach, describe, expect, it, vi } from 'vitest';
import { askAssistant, historyFrom } from '@/lib/assistant/client';
import { encodeEvent, TURN_MAX, type AssistantEvent } from '@/lib/assistant/protocol';

/** Réponse NDJSON livrée par morceaux de quelques octets : un caractère accentué peut être coupé. */
function ndjson(events: AssistantEvent[], size = 5): Response {
  const bytes = new TextEncoder().encode(events.map(encodeEvent).join(''));
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (let start = 0; start < bytes.length; start += size) controller.enqueue(bytes.slice(start, start + size));
      controller.close();
    },
  });
  return new Response(body, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8' } });
}

async function ask(reply: Response | Error, signal: AbortSignal = new AbortController().signal) {
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    if (init.signal?.aborted) throw new DOMException('Requête abandonnée', 'AbortError');
    if (reply instanceof Error) throw reply;
    return reply;
  });
  vi.stubGlobal('fetch', fetchMock);
  const events: AssistantEvent[] = [];
  await askAssistant({ question: 'Qui ?', locale: 'fr', history: [{ role: 'user', text: 'Avant' }], signal, onEvent: (event) => events.push(event) });
  return { events, fetchMock };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('client de l’assistant', () => {
  it('envoie la question en JSON et relaie les événements, même coupés au milieu d’un caractère', async () => {
    const all: AssistantEvent[] = [
      { type: 'delta', text: 'Réponse « accentuée » ' },
      { type: 'delta', text: 'en deux temps.' },
      { type: 'sources', sources: [{ label: 'Solvilo', href: '/fr/projets/solvilo' }] },
      { type: 'done' },
    ];
    const { events, fetchMock } = await ask(ndjson(all));
    expect(events).toEqual(all);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/assistant');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({ question: 'Qui ?', locale: 'fr', history: [{ role: 'user', text: 'Avant' }] });
  });

  it('refus 429 → error/limit ; tout autre refus → error/unavailable', async () => {
    expect((await ask(Response.json({ error: 'limit' }, { status: 429 }))).events).toEqual([{ type: 'error', code: 'limit' }]);
    expect((await ask(Response.json({ error: 'invalid' }, { status: 400 }))).events).toEqual([{ type: 'error', code: 'unavailable' }]);
    expect((await ask(new Response('<html>', { status: 502 }))).events).toEqual([{ type: 'error', code: 'unavailable' }]);
  });

  it('erreur réseau → error/unavailable', async () => {
    expect((await ask(new TypeError('Failed to fetch'))).events).toEqual([{ type: 'error', code: 'unavailable' }]);
  });

  it('flux coupé sans done ni error → error/unavailable à la fin', async () => {
    const { events } = await ask(ndjson([{ type: 'delta', text: 'Début' }]));
    expect(events).toEqual([{ type: 'delta', text: 'Début' }, { type: 'error', code: 'unavailable' }]);
  });

  it('abandon (panneau fermé) : aucun événement', async () => {
    const controller = new AbortController();
    controller.abort();
    expect((await ask(ndjson([{ type: 'done' }]), controller.signal)).events).toEqual([]);
  });
});

describe('historique envoyé', () => {
  it('les 6 derniers vrais échanges, sans les messages d’erreur, textes bornés', () => {
    const messages = [
      ...Array.from({ length: 4 }, (_, index) => [
        { who: 'me' as const, text: `question ${index}` },
        { who: 'bot' as const, text: `réponse ${index}` },
      ]).flat(),
      { who: 'bot' as const, text: 'Erreur', error: true },
      { who: 'bot' as const, text: 'x'.repeat(TURN_MAX + 50) },
    ];
    const history = historyFrom(messages);
    expect(history).toHaveLength(6);
    expect(history[0]).toEqual({ role: 'assistant', text: 'réponse 1' });
    expect(history.some(({ text }) => text === 'Erreur')).toBe(false);
    expect(history.at(-1)?.text).toHaveLength(TURN_MAX);
    expect(history.at(-2)).toEqual({ role: 'assistant', text: 'réponse 3' });
  });
});
