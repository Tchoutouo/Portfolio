/**
 * POST /api/assistant (spec § 5.6).
 *
 * Entrée : `{ question, locale, history }`. Sortie : un flux NDJSON (protocol.ts).
 *
 * Avant tout flux, des refus en JSON, sans cache :
 * - autre site → 403 ;
 * - corps trop grand → 413 ;
 * - entrée invalide → 400 ;
 * - limite du jour atteinte → 429.
 *
 * Sans clé OpenAI, la réponse vient de la base de démonstration. Avec la clé :
 * - les 5 extraits les plus proches de la question, dans la langue de la page ;
 * - puis la réponse du modèle, en flux.
 *
 * Un seul signal coupe l'appel au modèle : délai de 20 s, requête abandonnée ou flux annulé.
 *
 * Journal : des compteurs seulement. Ni question, ni réponse, ni adresse IP.
 */
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { routing } from '@/i18n/routing';
import { clientIp } from '@/lib/contact/client-ip';
import { crossOrigin, readBody } from '@/lib/http/request';
import { readAssistantConfig, type AssistantConfig } from './config';
import type { AssistantEngine } from './engine';
import { buildIndex, createIndexStore, type IndexedChunk } from './index-store';
import { answerFromKb } from './kb';
import { createDailyLimiter } from './limits';
import { createOpenAiEngine } from './openai';
import { buildMessages, instructions } from './prompt';
import { encodeEvent, HISTORY_MAX, QUESTION_MAX, type AssistantErrorCode, type AssistantEvent, type AssistantSource, type AssistantTurn } from './protocol';
import { topK } from './search';

export const ASSISTANT_TIMEOUT_MS = 20_000;
export const MAX_BODY_BYTES = 16 * 1024;
/** Longueur d'un tour d'historique : une réponse de l'assistant dépasse la limite d'une question. */
const TURN_MAX = 2000;
const EXCERPTS = 5;
const SOURCES_MAX = 3;
const COOKIE = 'yv_ai';
const COOKIE_MAX_AGE = 86_400;

export type AssistantLogEvent =
  | 'answered_kb'
  | 'answered_openai'
  | 'limited'
  | 'invalid'
  | 'cross_origin'
  | 'too_large'
  | 'timeout'
  | 'aborted'
  | 'error';

export type AssistantDeps = {
  readConfig: () => AssistantConfig;
  limiter: (limit: number) => { allow(keys: string[]): boolean };
  engine: (config: NonNullable<AssistantConfig['openai']>) => AssistantEngine;
  index: (engine: AssistantEngine) => Promise<IndexedChunk[]>;
  log: (event: AssistantLogEvent) => void;
  timeoutMs: number;
};

const REFUSALS: readonly AssistantLogEvent[] = ['limited', 'invalid', 'cross_origin', 'too_large'];
const ERRORS: readonly AssistantLogEvent[] = ['timeout', 'error'];

/** Journal par compteurs, cumulés depuis le démarrage : une ligne par requête. */
export function counterLog(write: (line: string) => void = (line) => console.info(line)): AssistantDeps['log'] {
  const counts = { questions: 0, refusals: 0, errors: 0 };
  return (event) => {
    if (REFUSALS.includes(event)) counts.refusals += 1;
    else counts.questions += 1;
    if (ERRORS.includes(event)) counts.errors += 1;
    write(`assistant: ${event} (questions=${counts.questions}, refus=${counts.refusals}, erreurs=${counts.errors})`);
  };
}

const bodySchema = z.object({
  question: z.string().trim().min(1).max(QUESTION_MAX),
  locale: z.enum(routing.locales),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().trim().min(1).max(TURN_MAX) }))
    .max(HISTORY_MAX)
    .default([]),
});

/** Sel du hachage des adresses IP, tiré au démarrage : les clés ne survivent pas au processus. */
const SALT = randomBytes(16).toString('hex');
const hashIp = (ip: string) => createHash('sha256').update(SALT).update(ip).digest('hex');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function visitorCookie(headers: Headers): string | null {
  for (const part of (headers.get('cookie') ?? '').split(';')) {
    const [name, value] = part.trim().split('=');
    if (name === COOKIE) return value && UUID.test(value) ? value : null;
  }
  return null;
}

/** Index partagé par tout le processus : calculé à la première question en mode OpenAI. */
let sharedIndex: ReturnType<typeof createIndexStore> | null = null;
const defaultIndex: AssistantDeps['index'] = (engine) => (sharedIndex ??= createIndexStore(() => buildIndex(engine))).get();

function limiterPerLimit(): AssistantDeps['limiter'] {
  const limiters = new Map<number, ReturnType<typeof createDailyLimiter>>();
  return (limit) => {
    let limiter = limiters.get(limit);
    if (!limiter) {
      limiter = createDailyLimiter({ limit });
      limiters.set(limit, limiter);
    }
    return limiter;
  };
}

/** Attend la promesse, sauf si le signal coupe avant (l'index continue alors de se construire). */
function untilAborted<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
}

const NO_STORE = { 'Cache-Control': 'no-store' };
/** no-transform : ni la compression de Next ni un proxy ne doivent retenir les morceaux. */
const STREAM_HEADERS = {
  'Content-Type': 'application/x-ndjson; charset=utf-8',
  'Cache-Control': 'no-store, no-transform',
  'X-Accel-Buffering': 'no',
};

export function createAssistantHandler(overrides: Partial<AssistantDeps> = {}): (request: Request) => Promise<Response> {
  const deps: AssistantDeps = {
    readConfig: () => readAssistantConfig(),
    limiter: limiterPerLimit(),
    engine: (config) => createOpenAiEngine(config),
    index: defaultIndex,
    log: counterLog(),
    timeoutMs: ASSISTANT_TIMEOUT_MS,
    ...overrides,
  };

  const refuse = (status: number, error: AssistantErrorCode, event: AssistantLogEvent) => {
    deps.log(event);
    return Response.json({ error }, { status, headers: NO_STORE });
  };

  /** Réponse du modèle, en flux. */
  function streamAnswer(
    request: Request,
    openai: NonNullable<AssistantConfig['openai']>,
    input: { question: string; locale: (typeof routing.locales)[number]; history: AssistantTurn[] },
  ): ReadableStream<Uint8Array> {
    const encoder = new TextEncoder();
    const cancelled = new AbortController();
    const timeout = AbortSignal.timeout(deps.timeoutMs);
    const signal = AbortSignal.any([request.signal, cancelled.signal, timeout]);

    return new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: AssistantEvent) => {
          try {
            controller.enqueue(encoder.encode(encodeEvent(event)));
          } catch {
            // Flux déjà annulé par le client : plus personne ne lit.
          }
        };
        try {
          const engine = deps.engine(openai);
          const index = await untilAborted(deps.index(engine), signal);
          const previous = input.history.findLast((turn) => turn.role === 'user')?.text;
          const [query] = await engine.embed([previous ? `${previous}\n${input.question}` : input.question], signal);
          signal.throwIfAborted();
          const pool = index.filter(({ chunk }) => chunk.locale === input.locale);
          const excerpts = topK(query, pool.map(({ chunk, vector }) => ({ vector, item: chunk })), EXCERPTS).map(({ item }) => item);
          const messages = buildMessages({ ...input, excerpts });
          for await (const text of engine.answer({ instructions: instructions(input.locale), messages }, signal)) {
            signal.throwIfAborted();
            send({ type: 'delta', text });
          }
          const sources: AssistantSource[] = [];
          for (const { source } of excerpts) if (!sources.some(({ href }) => href === source.href)) sources.push(source);
          send({ type: 'sources', sources: sources.slice(0, SOURCES_MAX) });
          send({ type: 'done' });
          deps.log('answered_openai');
        } catch {
          if (timeout.aborted) {
            send({ type: 'error', code: 'timeout' });
            deps.log('timeout');
          } else if (signal.aborted) {
            deps.log('aborted');
          } else {
            send({ type: 'error', code: 'unavailable' });
            deps.log('error');
          }
        }
        try {
          controller.close();
        } catch {
          // Déjà annulé.
        }
      },
      cancel(reason) {
        cancelled.abort(reason);
      },
    });
  }

  return async (request) => {
    if (crossOrigin(request.headers)) return refuse(403, 'invalid', 'cross_origin');
    if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) return refuse(413, 'invalid', 'too_large');
    const raw = await readBody(request, MAX_BODY_BYTES);
    if (raw === null) return refuse(413, 'invalid', 'too_large');
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return refuse(400, 'invalid', 'invalid');
    }
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) return refuse(400, 'invalid', 'invalid');
    const { question, locale, history } = parsed.data;

    const config = deps.readConfig();
    const visitor = visitorCookie(request.headers);
    const id = visitor ?? randomUUID();
    if (!deps.limiter(config.dailyLimit).allow([`ip:${hashIp(clientIp(request.headers))}`, `v:${id}`])) {
      return refuse(429, 'limit', 'limited');
    }

    const headers = new Headers(STREAM_HEADERS);
    if (!visitor) {
      headers.append('Set-Cookie', `${COOKIE}=${id}; Path=/api/assistant; Max-Age=${COOKIE_MAX_AGE}; HttpOnly; Secure; SameSite=Lax`);
    }

    if (!config.openai) {
      const { text, sources } = answerFromKb(question, locale);
      deps.log('answered_kb');
      const events: AssistantEvent[] = [{ type: 'delta', text }, { type: 'sources', sources }, { type: 'done' }];
      return new Response(events.map(encodeEvent).join(''), { headers });
    }
    return new Response(streamAnswer(request, config.openai, { question, locale, history }), { headers });
  };
}
