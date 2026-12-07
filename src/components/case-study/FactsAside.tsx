import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

export type Fact = { label: string; value: ReactNode; emphasis?: boolean };

type Props = {
  /** Nom de la zone (« Fiche du projet »). */
  label: string;
  facts: Fact[];
  links: { label: string; href: string }[];
  /** Page légère : la fiche occupe toute la largeur, en colonnes. */
  wide?: boolean;
};

/**
 * Fiche d'un projet (CaseStudy.dc.html) : liste de définitions, puis liens externes.
 * Étude de cas : colonne à gauche du récit, collante sur grand écran (.cs-facts).
 */
export function FactsAside({ label, facts, links, wide = false }: Props) {
  const t = useTranslations('common');
  return (
    <aside aria-label={label} className={wide ? 'min-w-0' : 'cs-facts max-w-85 min-w-0 flex-[1_1_260px]'}>
      <dl
        className={`m-0 border-t border-fg ${wide ? 'grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-x-10' : 'flex flex-col'}`}
      >
        {facts.map((fact) => (
          <div key={fact.label} className="flex flex-col gap-1 border-b border-border py-[15px]">
            <dt className="text-[13px] text-muted">{fact.label}</dt>
            <dd
              className={
                fact.emphasis
                  ? 'm-0 font-display text-[22px] leading-[1.45] font-semibold'
                  : 'm-0 text-[16px] leading-[1.45]'
              }
            >
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>
      {links.length > 0 ? (
        <div className="flex flex-wrap gap-2 py-4">
          {links.map((link) => (
            <a key={link.href} href={link.href} target="_blank" rel="noopener" className="yv-qlink" style={{ color: 'var(--link)' }}>
              {link.label}
              <span className="yv-sr"> {t('newTab')}</span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </a>
          ))}
        </div>
      ) : null}
    </aside>
  );
}
