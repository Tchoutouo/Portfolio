import { describe, expect, it } from 'vitest';
import { createOpenAiEngine } from '@/lib/assistant/openai';

const CONFIG = { apiKey: 'sk-test', model: 'model-a', embeddingModel: 'embed-b' };
const BASE_URL = 'https://api.test/v1';

type Call = { url: string; body: Record<string, unknown>; signal: AbortSignal | null | undefined };

/** Faux serveur OpenAI : la vraie bibliothèque fait la requête, ce `fetch` y répond. */
function fakeFetch(respond: (call: Call) => Response) {
  const calls: Call[] = [];
  const fetch = async (input: string | URL | Request, init?: RequestInit) => {
    const call = { url: input instanceof Request ? input.url : String(input), body: JSON.parse(String(init?.body)), signal: init?.signal };
    calls.push(call);
    return respond(call);
  };
  return { fetch: fetch as typeof globalThis.fetch, calls };
}

const sseLine = (event: { type: string }) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
const sse = (events: { type: string }[]) =>
  new Response(events.map(sseLine).join(''), { headers: { 'content-type': 'text/event-stream' } });
const delta = (text: string) => ({ type: 'response.output_text.delta', delta: text, item_id: 'msg_1', output_index: 0, content_index: 0 });
const float32 = (vector: number[]) => Buffer.from(new Float32Array(vector).buffer).toString('base64');

async function collect(parts: AsyncIterable<string>): Promise<string[]> {
  const out: string[] = [];
  for await (const part of parts) out.push(part);
  return out;
}

const QUESTION = { instructions: 'Règles', messages: [{ role: 'user' as const, content: 'Q' }] };

describe('moteur OpenAI', () => {
  it('embed : modèle d’embeddings, lots de 100, vecteurs dans l’ordre des textes', async () => {
    const { fetch, calls } = fakeFetch(({ body }) =>
      Response.json({
        object: 'list',
        model: 'embed-b',
        // Ordre inversé : le moteur doit se fier au champ index.
        data: (body.input as string[])
          .map((text, index) => ({ object: 'embedding', index, embedding: float32([Number(text.slice(1)), 0.5]) }))
          .reverse(),
        usage: { prompt_tokens: 1, total_tokens: 1 },
      }),
    );
    const texts = Array.from({ length: 150 }, (_, index) => `t${index}`);
    const vectors = await createOpenAiEngine(CONFIG, { fetch, baseURL: BASE_URL }).embed(texts);
    expect(calls.map((call) => [call.url, call.body.model, (call.body.input as string[]).length])).toEqual([
      [`${BASE_URL}/embeddings`, 'embed-b', 100],
      [`${BASE_URL}/embeddings`, 'embed-b', 50],
    ]);
    expect(vectors).toEqual(texts.map((_, index) => [index, 0.5]));
  });

  it('answer : modèle, consignes, flux sans stockage ; les morceaux de texte jusqu’à response.completed', async () => {
    const { fetch, calls } = fakeFetch(() =>
      sse([{ type: 'response.created' }, delta('Bon'), delta('jour'), { type: 'response.completed' }, delta(' en trop')]),
    );
    const parts = await collect(createOpenAiEngine(CONFIG, { fetch, baseURL: BASE_URL }).answer(QUESTION));
    expect(parts).toEqual(['Bon', 'jour']);
    expect(calls[0].url).toBe(`${BASE_URL}/responses`);
    expect(calls[0].body).toEqual({
      model: 'model-a',
      instructions: 'Règles',
      input: [{ role: 'user', content: 'Q' }],
      stream: true,
      store: false,
    });
  });

  it('un événement error ou response.failed, ou un flux qui s’arrête avant la fin : erreur', async () => {
    const endings = [
      [{ type: 'error', code: 'server_error', message: 'panne' }],
      [{ type: 'response.failed', response: { error: { code: 'server_error', message: 'panne' } } }],
      [{ type: 'response.incomplete', response: { incomplete_details: { reason: 'max_output_tokens' } } }],
      [],
    ];
    for (const ending of endings) {
      const { fetch } = fakeFetch(() => sse([delta('a'), ...ending]));
      await expect(collect(createOpenAiEngine(CONFIG, { fetch, baseURL: BASE_URL }).answer(QUESTION)), JSON.stringify(ending)).rejects.toThrow();
    }
  });

  it('abandon pendant le flux : l’itération échoue avec le motif du signal, sans finir en silence', async () => {
    const encoder = new TextEncoder();
    const { fetch } = fakeFetch(({ signal }) => {
      const body = new ReadableStream({
        start(controller) {
          controller.enqueue(encoder.encode(sseLine(delta('a'))));
          signal?.addEventListener('abort', () => controller.error(signal.reason));
        },
      });
      return new Response(body, { headers: { 'content-type': 'text/event-stream' } });
    });
    const abort = new AbortController();
    const parts: string[] = [];
    const run = (async () => {
      for await (const part of createOpenAiEngine(CONFIG, { fetch, baseURL: BASE_URL }).answer(QUESTION, abort.signal)) {
        parts.push(part);
        abort.abort(new Error('délai dépassé'));
      }
    })();
    await expect(run).rejects.toThrow('délai dépassé');
    expect(parts).toEqual(['a']);
  });
});
