/**
 * Contenus manquants (décision 5.1 de la spec, choix B d'Yvan).
 *
 * Une information inconnue s'écrit `missing('[à préciser]')` (ou `missing('[to be confirmed]')`),
 * jamais avec une valeur plausible. Elle s'affiche en développement, pour voir ce qui reste à
 * remplir, et disparaît du site en production.
 */

export type Missing = { readonly kind: 'missing'; readonly placeholder: string };
export type Text = string | Missing;
/** Une phrase faite de fragments joints par une espace ; un fragment peut manquer. */
export type RichText = Text | readonly Text[];

export function missing(placeholder: string): Missing {
  return Object.freeze({ kind: 'missing', placeholder });
}

export function isMissing(value: unknown): value is Missing {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as Missing).kind === 'missing' &&
    typeof (value as Missing).placeholder === 'string'
  );
}

/**
 * Vrai en développement, faux par défaut au build de production.
 * `SHOW_PLACEHOLDERS=true|false` force la valeur.
 */
export const SHOW_PLACEHOLDERS: boolean =
  process.env.SHOW_PLACEHOLDERS !== undefined
    ? process.env.SHOW_PLACEHOLDERS === 'true'
    : process.env.NODE_ENV !== 'production';

/**
 * Texte à afficher, ou `null` s'il ne faut rien afficher.
 * Dans une phrase, les fragments manquants sont retirés en production ; le séparateur qui
 * précède un fragment manquant (« · ») fait partie de ce fragment.
 */
export function show(value: RichText | undefined, placeholders: boolean = SHOW_PLACEHOLDERS): string | null {
  if (value === undefined) return null;
  if (typeof value === 'string') return value;
  if (isMissing(value)) return placeholders ? value.placeholder : null;
  const parts = value
    .map((part) => (typeof part === 'string' ? part : placeholders ? part.placeholder : null))
    .filter((part): part is string => part !== null);
  const hasKnownPart = value.some((part) => typeof part === 'string');
  if (parts.length === 0 || (!placeholders && !hasKnownPart)) return null;
  return parts.join(' ');
}

/**
 * Une valeur résolue utilisable comme vraie donnée (adresse, lien) : `null` si elle manque
 * ou si c'est l'emplacement affiché en développement. Aucun texte réel ne contient « [ ».
 */
export function known(value: string | null): string | null {
  return value !== null && !value.includes('[') ? value : null;
}

export type MissingEntry = { path: string; placeholder: string };

function segmentFor(item: unknown, index: number): string {
  if (typeof item === 'object' && item !== null) {
    const { slug, id } = item as { slug?: unknown; id?: unknown };
    if (typeof slug === 'string') return slug;
    if (typeof id === 'string') return id;
  }
  return String(index);
}

/** Toutes les valeurs manquantes d'un contenu, avec leur chemin (`projects.bizen.fr.role`). */
export function collectMissing(value: unknown, path = ''): MissingEntry[] {
  if (isMissing(value)) return [{ path, placeholder: value.placeholder }];
  const join = (segment: string) => (path ? `${path}.${segment}` : segment);
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectMissing(item, join(segmentFor(item, index))));
  }
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([key, item]) => collectMissing(item, join(key)));
  }
  return [];
}
