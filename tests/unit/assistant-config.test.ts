import { describe, expect, it } from 'vitest';
import { readAssistantConfig } from '@/lib/assistant/config';

const FULL = { OPENAI_API_KEY: 'sk-test', OPENAI_MODEL: 'model-a', OPENAI_EMBEDDING_MODEL: 'embed-b' };

describe('configuration de l’assistant', () => {
  it('mode OpenAI avec la clé et les deux modèles, valeurs rognées', () => {
    expect(readAssistantConfig({ OPENAI_API_KEY: ' sk-test ', OPENAI_MODEL: 'model-a', OPENAI_EMBEDDING_MODEL: 'embed-b\n' }).openai).toEqual({
      apiKey: 'sk-test',
      model: 'model-a',
      embeddingModel: 'embed-b',
    });
  });

  it('sans l’une des trois variables, ou avec des espaces seulement : mode démonstration', () => {
    for (const key of Object.keys(FULL)) {
      expect(readAssistantConfig({ ...FULL, [key]: undefined }).openai, key).toBeNull();
      expect(readAssistantConfig({ ...FULL, [key]: '   ' }).openai, key).toBeNull();
    }
  });

  it('questions par jour : 20 par défaut, réglable, 20 si la valeur n’est pas un entier positif', () => {
    expect(readAssistantConfig({}).dailyLimit).toBe(20);
    expect(readAssistantConfig({ ASSISTANT_DAILY_LIMIT: '5' }).dailyLimit).toBe(5);
    for (const bad of ['0', '-3', 'abc', '2.5', '']) {
      expect(readAssistantConfig({ ASSISTANT_DAILY_LIMIT: bad }).dailyLimit, bad).toBe(20);
    }
  });
});
