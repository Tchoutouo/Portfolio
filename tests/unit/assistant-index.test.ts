import { describe, expect, it, vi } from 'vitest';
import { buildChunks } from '@/lib/assistant/chunks';
import type { AssistantEngine } from '@/lib/assistant/engine';
import { buildIndex, createIndexStore, type IndexedChunk } from '@/lib/assistant/index-store';

const engineWith = (embed: AssistantEngine['embed']): AssistantEngine => ({
  embed,
  answer: () => {
    throw new Error('inutile ici');
  },
});

describe('index des extraits, en mémoire', () => {
  it('deux demandes simultanées ne le construisent qu’une fois, la suivante le réutilise', async () => {
    const build = vi.fn(async (): Promise<IndexedChunk[]> => []);
    const store = createIndexStore(build);
    const [first, second] = await Promise.all([store.get(), store.get()]);
    expect(first).toBe(second);
    await store.get();
    expect(build).toHaveBeenCalledTimes(1);
  });

  it('après un échec, la demande suivante le reconstruit', async () => {
    const build = vi.fn<() => Promise<IndexedChunk[]>>().mockRejectedValueOnce(new Error('panne')).mockResolvedValueOnce([]);
    const store = createIndexStore(build);
    await expect(store.get()).rejects.toThrow('panne');
    await expect(store.get()).resolves.toEqual([]);
    expect(build).toHaveBeenCalledTimes(2);
  });

  it('construction : chaque extrait français puis anglais, avec son vecteur', async () => {
    const embed = vi.fn(async (texts: string[]) => texts.map((text) => [text.length]));
    const index = await buildIndex(engineWith(embed));
    const chunks = [...buildChunks('fr'), ...buildChunks('en')];
    expect(embed).toHaveBeenCalledTimes(1);
    expect(index.map(({ chunk }) => chunk)).toEqual(chunks);
    expect(index.map(({ vector }) => vector)).toEqual(chunks.map(({ text }) => [text.length]));
  });

  it('construction : un vecteur manquant fait échouer, plutôt qu’un index décalé', async () => {
    await expect(buildIndex(engineWith(async (texts) => texts.slice(1).map(() => [1])))).rejects.toThrow();
  });
});
