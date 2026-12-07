'use client';

import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import type { PublicationView } from '@/lib/content/resolve';
import type { Publication } from '@/lib/content/schemas';
import { filterPublications, readHref, visiblePubFilters, type PubFilter } from '@/lib/publications';
import { CiteBox } from './CiteBox';

/** Couleurs de l'étiquette de statut (Publications.dc.html : ST). */
const STATUS: Record<Publication['status'], { bg: string; fg: string }> = {
  published: { bg: '#C6F15B', fg: '#101B20' },
  accepted: { bg: '#00C9D8', fg: '#101B20' },
  preparation: { bg: 'transparent', fg: 'var(--muted)' },
};

/** Liste des articles (Publications.dc.html) : filtres par statut, compteur annoncé, citation. */
export function PublicationsList({ publications }: { publications: PublicationView[] }) {
  const t = useTranslations('research');
  const [filter, setFilter] = useState<PubFilter>('all');
  const filters = visiblePubFilters(publications);
  const shown = filterPublications(publications, filter);

  return (
    <section aria-labelledby="articles-titre" className="mx-auto flex max-w-300 flex-col gap-5.5 px-6 pb-26">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="articles-titre" className="m-0 font-display text-[30px] font-semibold tracking-[-0.02em]">
          {t('pubList')}
        </h2>
        {filters.length > 0 ? (
          <div role="group" aria-label={t('pubFilter')} className="flex flex-wrap gap-2">
            {filters.map((id) => (
              <button key={id} type="button" className="pg-chip" aria-pressed={id === filter} onClick={() => setFilter(id)}>
                {t(`filters.${id}`)}
                {/* Le nombre se lit dans la liste ; le compteur annonce le résultat du filtre. */}
                <span className="text-[12px] opacity-70" aria-hidden="true">
                  {filterPublications(publications, id).length}
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <p role="status" className="yv-sr m-0">
        {t('pubCount', { count: shown.length })}
      </p>
      <ol role="list" className="m-0 flex list-none flex-col gap-4 p-0">
        {shown.map((publication) => (
          <PublicationItem key={publication.id} publication={publication} />
        ))}
      </ol>
    </section>
  );
}

function PublicationItem({ publication }: { publication: PublicationView }) {
  const t = useTranslations('research');
  const tc = useTranslations('common');
  const [citeOpen, setCiteOpen] = useState(false);
  const citeId = useId();
  const href = readHref(publication);
  const status = STATUS[publication.status];

  return (
    <li className="pg-card pg-pub">
      <div className="flex flex-col items-start gap-2.5">
        <span className="font-display text-[34px] leading-none font-bold tracking-[-0.03em]">{publication.year}</span>
        <span className="pg-status" style={{ background: status.bg, color: status.fg }}>
          <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-current" />
          {t(`status.${publication.status}`)}
        </span>
      </div>
      <div className="flex min-w-0 flex-col gap-2.5">
        <span className="text-[14px] font-semibold text-accent">{publication.venue}</span>
        {/* Le titre reste dans la langue de l'article ; la version anglaise ajoute une glose. */}
        <h3 lang="fr" className="m-0 font-display text-[22px] leading-[1.3] font-semibold tracking-[-0.01em]">
          {publication.title}
        </h3>
        {publication.gloss ? <p className="m-0 text-[14px] text-muted italic">{publication.gloss}</p> : null}
        {publication.authors ? <p className="m-0 text-[14.5px] text-muted">{publication.authors}</p> : null}
        {publication.abstract ? <p className="m-0 text-[15.5px] leading-[1.6]">{publication.abstract}</p> : null}
        {publication.tags.length > 0 ? (
          <ul role="list" aria-label={t('pubKw')} className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {publication.tags.map((tag) => (
              <li key={tag} className="pg-tag">
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-1.5 flex flex-wrap gap-2">
          {href ? (
            <a href={href} target="_blank" rel="noopener" className="pg-btn">
              {t('read')}
              <span className="yv-sr"> {tc('newTab')}</span>
              <Arrow />
            </a>
          ) : (
            // Lien désactivé (motif ARIA) : sans adresse, il n'est ni suivi ni atteint au clavier.
            <a role="link" aria-disabled="true" className="pg-btn">
              {t('soon')}
              <Arrow />
            </a>
          )}
          {publication.bibtex ? (
            <button type="button" className="pg-btn" aria-expanded={citeOpen} aria-controls={citeId} onClick={() => setCiteOpen((open) => !open)}>
              {t('pubCite')}
            </button>
          ) : null}
        </div>
        {publication.bibtex ? <CiteBox id={citeId} bibtex={publication.bibtex} open={citeOpen} /> : null}
      </div>
    </li>
  );
}

function Arrow() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
