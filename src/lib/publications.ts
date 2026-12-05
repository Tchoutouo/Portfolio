// Page Publications (Publications.dc.html) : filtres par statut et lien de lecture.
import type { Publication } from '@/lib/content/schemas';

type Status = Publication['status'];
export type PubFilter = 'all' | Status;

/** Ordre des filtres de la maquette. */
export const PUB_FILTERS: readonly PubFilter[] = ['all', 'published', 'accepted', 'preparation'];

/** Les articles que montre un filtre, dans l'ordre du contenu. */
export function filterPublications<T extends { status: Status }>(publications: readonly T[], filter: PubFilter): T[] {
  return filter === 'all' ? [...publications] : publications.filter((publication) => publication.status === filter);
}

/** Les filtres qui trouvent au moins un article : un filtre vide disparaît (spec, contenus manquants). */
export function visiblePubFilters(publications: readonly { status: Status }[]): PubFilter[] {
  return PUB_FILTERS.filter((filter) => filterPublications(publications, filter).length > 0);
}

/** Adresse de lecture : le DOI résolu par doi.org ; sans DOI, « Bientôt disponible ». */
export function readHref(publication: { doi?: string }): string | null {
  return publication.doi ? `https://doi.org/${publication.doi}` : null;
}
