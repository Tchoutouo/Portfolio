/**
 * Configuration de l'assistant, lue à l'exécution. En production, elle vient de
 * /opt/portfolio/prod/web.env.
 *
 * Le mode OpenAI demande la clé et les deux modèles. Sans l'un d'eux, l'assistant répond avec la
 * base de démonstration (kb.ts).
 */

export type AssistantConfig = {
  openai: { apiKey: string; model: string; embeddingModel: string } | null;
  /** Questions par visiteur et par jour. */
  dailyLimit: number;
};

const DEFAULT_DAILY_LIMIT = 20;

export function readAssistantConfig(env: Record<string, string | undefined> = process.env): AssistantConfig {
  const value = (key: string) => env[key]?.trim() || null;
  const apiKey = value('OPENAI_API_KEY');
  const model = value('OPENAI_MODEL');
  const embeddingModel = value('OPENAI_EMBEDDING_MODEL');
  const limit = Number(value('ASSISTANT_DAILY_LIMIT') ?? DEFAULT_DAILY_LIMIT);
  return {
    openai: apiKey && model && embeddingModel ? { apiKey, model, embeddingModel } : null,
    dailyLimit: Number.isInteger(limit) && limit > 0 ? limit : DEFAULT_DAILY_LIMIT,
  };
}
