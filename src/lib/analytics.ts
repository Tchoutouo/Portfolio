/**
 * Mesure d'audience avec Umami (auto-hébergé sur stats.yvaltt.com, sans cookies).
 *
 * - `umamiScript` décide si le script est inséré : seulement avec un identifiant de site valable.
 * - `track` envoie un événement depuis le code (formulaire, assistant).
 * - `eventAttributes` pose un événement sur un lien : le script d'Umami suit lui-même les clics
 *   sur les éléments qui portent `data-umami-event`.
 *
 * Les données d'un événement sont des valeurs fixées par le site (lieu, résultat, sujet proposé),
 * jamais un texte saisi par le visiteur (spec § 5.8).
 */
import type { Locale } from '@/i18n/routing';

/** Les événements d'IMPLEMENTATION.md § 10, avec leurs données. */
export type AnalyticsEvents = {
  contact_cta_click: { location: 'header' | 'menu' | 'article' };
  contact_form_submit: { result: 'sent' | 'invalid' | 'rate' | 'unavailable' };
  assistant_open: undefined;
  assistant_question: { via: 'suggestion'; topic: string } | { via: 'typed' };
  cv_download: { location: 'hero' | 'about' | 'footer' };
  lang_switch: { from: Locale; to: Locale };
  case_study_open: { slug: string; location: 'card' | 'dialog' | 'graph' | 'next' };
};

type EventArgs<K extends keyof AnalyticsEvents> = AnalyticsEvents[K] extends undefined ? [] : [data: AnalyticsEvents[K]];

declare global {
  interface Window {
    /** Posé par le script d'Umami une fois chargé ; absent s'il est bloqué. */
    umami?: { track(name: string, data?: Record<string, unknown>): unknown };
  }
}

/**
 * Envoie un événement si le script d'Umami est là. Sans lui (bloqueur, panne, pas encore
 * chargé), rien ne se passe : la mesure ne doit jamais gêner le site.
 */
export function track<K extends keyof AnalyticsEvents>(name: K, ...args: EventArgs<K>): void {
  if (typeof window === 'undefined') return;
  try {
    const sent = window.umami?.track(name, args[0]);
    // Une promesse rejetée (réseau coupé, hook en échec) ne doit pas finir en rejet non traité.
    if (typeof (sent as PromiseLike<unknown> | undefined)?.then === 'function') Promise.resolve(sent).catch(() => undefined);
  } catch {
    // Une erreur du script ne remonte pas au site.
  }
}

/** Attributs à poser sur un lien : `data-umami-event` et un `data-umami-event-<clé>` par donnée. */
export function eventAttributes<K extends keyof AnalyticsEvents>(name: K, ...args: EventArgs<K>): Record<string, string> {
  const attributes: Record<string, string> = { 'data-umami-event': name };
  for (const [key, value] of Object.entries(args[0] ?? {})) attributes[`data-umami-event-${key}`] = String(value);
  return attributes;
}

export const UMAMI_DEFAULT_SRC = 'https://stats.yvaltt.com/script.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Script d'Umami valable : identifiant de site au format UUID, adresse https (par défaut stats.yvaltt.com). */
function umamiSource(input: { websiteId?: string; src?: string }): { src: URL; websiteId: string } | null {
  const websiteId = input.websiteId?.trim() ?? '';
  if (!UUID.test(websiteId)) return null;
  let src: URL;
  try {
    src = new URL(input.src?.trim() || UMAMI_DEFAULT_SRC);
  } catch {
    return null;
  }
  if (src.protocol !== 'https:') return null;
  return { src, websiteId };
}

/**
 * Le script à insérer, ou null. L'identifiant doit être un UUID (un emplacement ou une valeur
 * vide ne charge rien) et l'adresse du script doit être en https. `domains` limite la mesure au
 * domaine du site : un build lancé ailleurs (localhost, préproduction) n'envoie rien.
 */
export function umamiScript(input: {
  websiteId?: string;
  src?: string;
  siteUrl: string;
}): { src: string; websiteId: string; domains: string } | null {
  const source = umamiSource(input);
  if (!source) return null;
  return { src: source.src.href, websiteId: source.websiteId, domains: new URL(input.siteUrl).hostname };
}

/**
 * Origine du script d'Umami, pour la politique de sécurité du contenu (CSP) : la même règle que
 * `umamiScript`, pour que la CSP n'autorise que ce que la page charge vraiment.
 */
export function umamiOrigin(input: { websiteId?: string; src?: string }): string | null {
  return umamiSource(input)?.src.origin ?? null;
}
