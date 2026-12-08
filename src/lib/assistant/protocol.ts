/**
 * Protocole de l'assistant, partagé par la route POST /api/assistant et le widget.
 *
 * La réponse est un flux NDJSON (un objet JSON par ligne) :
 * - des `delta`, qui sont des morceaux de texte ;
 * - puis `sources` ;
 * - puis `done`.
 *
 * `error` remplace la suite quand la réponse échoue en cours de route. Le parseur ignore toute
 * ligne illisible ou inattendue, plutôt que d'interrompre le widget.
 */

export const QUESTION_MAX = 300;
export const HISTORY_MAX = 6;
/** Longueur d'un tour d'historique : une réponse de l'assistant dépasse la limite d'une question. */
export const TURN_MAX = 2000;

/** Lien vers la page du site d'où vient la réponse ; l'adresse est un chemin du site (« /fr/a-propos#contact »). */
export type AssistantSource = { label: string; href: string };
export type AssistantTurn = { role: 'user' | 'assistant'; text: string };
export type AssistantErrorCode = 'invalid' | 'limit' | 'timeout' | 'unavailable';
export type AssistantEvent =
  | { type: 'delta'; text: string }
  | { type: 'sources'; sources: AssistantSource[] }
  | { type: 'done' }
  | { type: 'error'; code: AssistantErrorCode };

const ERROR_CODES: readonly string[] = ['invalid', 'limit', 'timeout', 'unavailable'] satisfies AssistantErrorCode[];

/** Une ligne : JSON.stringify échappe les sauts de ligne du texte, l'événement tient donc sur une seule. */
export function encodeEvent(event: AssistantEvent): string {
  return `${JSON.stringify(event)}\n`;
}

/** Un chemin du site : ni autre schéma (javascript:…), ni autre hôte (//…). */
function isSitePath(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\');
}

function isSource(value: unknown): value is AssistantSource {
  if (typeof value !== 'object' || value === null) return false;
  const { label, href } = value as Record<string, unknown>;
  return typeof label === 'string' && isSitePath(href);
}

function toEvent(line: string): AssistantEvent | null {
  let value: unknown;
  try {
    value = JSON.parse(line);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const event = value as Record<string, unknown>;
  switch (event.type) {
    case 'delta':
      return typeof event.text === 'string' ? { type: 'delta', text: event.text } : null;
    case 'sources':
      return Array.isArray(event.sources) && event.sources.every(isSource)
        ? { type: 'sources', sources: event.sources.map(({ label, href }) => ({ label, href })) }
        : null;
    case 'done':
      return { type: 'done' };
    case 'error':
      return typeof event.code === 'string' && ERROR_CODES.includes(event.code)
        ? { type: 'error', code: event.code as AssistantErrorCode }
        : null;
    default:
      return null;
  }
}

function parseLines(lines: string[]): AssistantEvent[] {
  return lines.flatMap((line) => {
    const event = line.trim() === '' ? null : toEvent(line);
    return event ? [event] : [];
  });
}

/**
 * Lecteur de flux : `push` reçoit les morceaux tels qu'ils arrivent, coupés n'importe où, et rend
 * les événements complets ; `end` rend la dernière ligne, si le flux ne finit pas par un saut.
 */
export function createEventParser(): { push(chunk: string): AssistantEvent[]; end(): AssistantEvent[] } {
  let pending = '';
  return {
    push(chunk) {
      const lines = (pending + chunk).split('\n');
      pending = lines.pop() ?? '';
      return parseLines(lines);
    },
    end() {
      const rest = pending;
      pending = '';
      return parseLines([rest]);
    },
  };
}
