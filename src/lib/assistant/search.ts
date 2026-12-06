/**
 * Recherche des extraits les plus proches d'une question : similarité cosinus entre l'embedding
 * de la question et celui de chaque extrait.
 */

/** Cosinus de l'angle entre deux vecteurs de même dimension ; 0 si l'un des deux est nul. */
export function cosine(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length) throw new Error(`Vecteurs de dimensions différentes (${a.length} et ${b.length}).`);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let index = 0; index < a.length; index++) {
    dot += a[index] * b[index];
    normA += a[index] * a[index];
    normB += b[index] * b[index];
  }
  return normA === 0 || normB === 0 ? 0 : dot / Math.sqrt(normA * normB);
}

/** Les `k` éléments les plus proches de la question, du plus proche au moins proche. */
export function topK<T>(
  query: readonly number[],
  items: readonly { vector: readonly number[]; item: T }[],
  k = 5,
): { item: T; score: number }[] {
  return items
    .map(({ vector, item }) => ({ item, score: cosine(query, vector) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
