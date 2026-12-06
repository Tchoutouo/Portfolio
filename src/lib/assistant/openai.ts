/**
 * Moteur OpenAI de l'assistant :
 * - les embeddings, par lots ;
 * - la réponse en flux, avec l'API Responses, sans stockage chez OpenAI.
 *
 * La clé n'est lue que sur le serveur et n'est jamais journalisée.
 */
import 'server-only';
import OpenAI from 'openai';
import type { AssistantConfig } from './config';
import type { AssistantEngine } from './engine';

const EMBED_BATCH = 100;

/**
 * Le SDK finit un flux abandonné sans erreur, ou lève sa propre erreur d'abandon. L'appelant reçoit
 * toujours le motif de son signal : il sait ainsi distinguer un délai dépassé d'une panne.
 */
function settle(error: unknown, signal: AbortSignal | undefined): unknown {
  return signal?.aborted ? signal.reason : error;
}

export function createOpenAiEngine(
  config: NonNullable<AssistantConfig['openai']>,
  options: { fetch?: typeof fetch; baseURL?: string } = {},
): AssistantEngine {
  const client = new OpenAI({ apiKey: config.apiKey, maxRetries: 1, timeout: 20_000, fetch: options.fetch, baseURL: options.baseURL });

  return {
    async embed(texts, signal) {
      const vectors: number[][] = [];
      try {
        for (let start = 0; start < texts.length; start += EMBED_BATCH) {
          const input = texts.slice(start, start + EMBED_BATCH);
          const response = await client.embeddings.create({ model: config.embeddingModel, input }, { signal });
          const ordered = [...response.data].sort((a, b) => a.index - b.index);
          vectors.push(...ordered.map(({ embedding }) => embedding));
        }
      } catch (error) {
        throw settle(error, signal);
      }
      return vectors;
    },

    async *answer({ instructions, messages }, signal) {
      try {
        const stream = await client.responses.create(
          { model: config.model, instructions, input: messages, stream: true, store: false },
          { signal },
        );
        for await (const event of stream) {
          if (event.type === 'response.output_text.delta') yield event.delta;
          else if (event.type === 'response.completed') return;
          else if (event.type === 'error' || event.type === 'response.failed' || event.type === 'response.incomplete') {
            throw new Error(`OpenAI : ${event.type}`);
          }
        }
      } catch (error) {
        throw settle(error, signal);
      }
      throw settle(new Error('OpenAI : flux interrompu avant la fin de la réponse.'), signal);
    },
  };
}
