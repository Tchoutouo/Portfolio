/**
 * Index des extraits : leurs embeddings sont calculés à la première question, puis gardés en
 * mémoire jusqu'au redémarrage du serveur (spec § 5.6).
 */
import { routing } from '@/i18n/routing';
import { buildChunks, type Chunk } from './chunks';
import type { AssistantEngine } from './engine';

export type IndexedChunk = { chunk: Chunk; vector: number[] };

/**
 * Une seule construction à la fois. Les demandes qui arrivent pendant le calcul attendent le même
 * résultat. Après un échec, la demande suivante relance le calcul.
 */
export function createIndexStore(build: () => Promise<IndexedChunk[]>): { get(): Promise<IndexedChunk[]> } {
  let pending: Promise<IndexedChunk[]> | null = null;
  return {
    get() {
      pending ??= build().catch((error: unknown) => {
        pending = null;
        throw error;
      });
      return pending;
    },
  };
}

/** Les extraits de toutes les langues, chacun avec son vecteur. */
export async function buildIndex(engine: AssistantEngine): Promise<IndexedChunk[]> {
  const chunks = routing.locales.flatMap((locale) => buildChunks(locale));
  const vectors = await engine.embed(chunks.map(({ text }) => text));
  if (vectors.length !== chunks.length) {
    throw new Error(`Index : ${vectors.length} vecteurs pour ${chunks.length} extraits.`);
  }
  return chunks.map((chunk, index) => ({ chunk, vector: vectors[index] }));
}
