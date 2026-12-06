/**
 * Ce que l'assistant attend d'un fournisseur de modèles : des embeddings, et une réponse en flux.
 * L'implémentation est openai.ts ; les tests la remplacent par un faux.
 */

export type EngineMessage = { role: 'user' | 'assistant'; content: string };

export type AssistantEngine = {
  /** Un vecteur par texte, dans l'ordre des textes. */
  embed(texts: string[], signal?: AbortSignal): Promise<number[][]>;
  /** Les morceaux de la réponse, au fil de l'eau ; échoue si la réponse n'arrive pas au bout. */
  answer(input: { instructions: string; messages: EngineMessage[] }, signal?: AbortSignal): AsyncIterable<string>;
};
