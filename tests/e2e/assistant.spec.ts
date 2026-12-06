import { expect, test } from '@playwright/test';

/** Le serveur de test n'a pas de clé OpenAI : l'assistant répond en mode démonstration. */
test.describe('API de l’assistant', () => {
  test('question valide : 200, flux NDJSON qui finit par done', async ({ request }) => {
    const response = await request.post('/api/assistant', { data: { question: 'Parle-moi de Solvilo', locale: 'fr' } });
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('application/x-ndjson; charset=utf-8');
    const events = (await response.text())
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    expect(events[0].text).toContain('Solvilo');
    expect(events.at(-1)).toEqual({ type: 'done' });
  });

  test('question vide : 400', async ({ request }) => {
    const response = await request.post('/api/assistant', { data: { question: '  ', locale: 'fr' } });
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ error: 'invalid' });
  });

  test('Origin d’un autre site : 403', async ({ request }) => {
    const response = await request.post('/api/assistant', {
      data: { question: 'Qui ?', locale: 'fr' },
      headers: { origin: 'https://evil.example' },
    });
    expect(response.status()).toBe(403);
  });
});
