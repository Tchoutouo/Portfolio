/**
 * Côté navigateur : pose une question à POST /api/assistant et relaie les événements du flux, au
 * fil de leur arrivée.
 *
 * Toute fin anormale devient un événement `error` :
 * - refus 429 → `limit` ;
 * - autre refus, panne réseau ou flux coupé → `unavailable`.
 *
 * Un abandon voulu (panneau fermé) ne produit rien.
 */
import type { Locale } from '@/i18n/routing';
import { createEventParser, HISTORY_MAX, TURN_MAX, type AssistantEvent, type AssistantTurn } from './protocol';

export type AskInput = {
  question: string;
  locale: Locale;
  history: AssistantTurn[];
  signal: AbortSignal;
  onEvent: (event: AssistantEvent) => void;
};

export async function askAssistant({ question, locale, history, signal, onEvent }: AskInput): Promise<void> {
  const fail = (code: 'limit' | 'unavailable') => {
    if (!signal.aborted) onEvent({ type: 'error', code });
  };

  let response: Response;
  try {
    response = await fetch('/api/assistant', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question, locale, history }),
      signal,
    });
  } catch {
    fail('unavailable');
    return;
  }
  if (!response.ok || !response.body) {
    const body: unknown = await response.json().catch(() => null);
    const code = typeof body === 'object' && body !== null && 'error' in body ? body.error : null;
    fail(code === 'limit' ? 'limit' : 'unavailable');
    return;
  }

  const parser = createEventParser();
  const decoder = new TextDecoder();
  const reader = response.body.getReader();
  let finished = false;
  const relay = (events: AssistantEvent[]) => {
    for (const event of events) {
      if (signal.aborted) return;
      if (event.type === 'done' || event.type === 'error') finished = true;
      onEvent(event);
    }
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      relay(parser.push(decoder.decode(value, { stream: true })));
    }
    relay(parser.push(decoder.decode()));
    relay(parser.end());
  } catch {
    // Coupure en cours de lecture : traitée ci-dessous comme un flux inachevé.
  }
  if (!finished) fail('unavailable');
}

/** Un message affiché dans le panneau ; l'accueil n'en fait pas partie. */
export type PanelMessage = { who: 'me' | 'bot'; text: string; error?: boolean };

/** L'historique envoyé avec la question : les derniers vrais échanges, sans les messages d'erreur. */
export function historyFrom(messages: readonly PanelMessage[]): AssistantTurn[] {
  return messages
    .filter(({ error, text }) => !error && text.trim() !== '')
    .slice(-HISTORY_MAX)
    .map(({ who, text }) => ({ role: who === 'me' ? 'user' : 'assistant', text: text.slice(0, TURN_MAX) }));
}
