'use client';

import { useTranslations } from 'next-intl';
import type { MouseEvent } from 'react';
import { Reveal } from '@/components/ui/Reveal';
import type { ProjectView } from '@/lib/content/resolve';
import { ProjectCover } from './ProjectCover';
import { ProjectLinkAnchor } from './ProjectLinkAnchor';
import { StackCoin } from './StackLogo';

const RIBBON = { orange: '#F47721', lime: '#C6F15B' } as const;

type Props = {
  project: ProjectView;
  /** Emplacements visibles (développement) : « [Capture à venir] » sur les tuiles à motif. */
  placeholders: boolean;
  /** Colonnes occupées dans la grille des projets phares. */
  span?: 1 | 2;
  /** Décalage de l'apparition, en millisecondes. */
  delay?: number;
  onDetails?: (project: ProjectView, trigger: HTMLElement) => void;
  /** Niveau du titre : h2 sous le h1 de la page Projets, h3 sous un titre de section. */
  headingLevel?: 'h2' | 'h3';
  /** Carte en tête de la page : sa capture se charge tout de suite, en priorité haute (LCP). */
  eager?: boolean;
};

/** Carte de projet (Home.dc.html, #travaux) : visuel, actions au survol, titre, type et logos. */
export function ProjectCard({ project, placeholders, span = 1, delay = 0, onDetails, headingLevel: Heading = 'h3', eager = false }: Props) {
  const t = useTranslations('projects');
  const tp = useTranslations('placeholders');
  const first = project.links[0];
  const open = (event: MouseEvent<HTMLButtonElement>) => onDetails?.(project, event.currentTarget);
  const srLabel = (
    <span className="yv-sr">
      {' '}
      {t('detailsOf')} {project.title}
    </span>
  );

  return (
    <Reveal
      as="article"
      className="yv-pcard min-w-0"
      data-card={project.slug}
      style={{ transitionDelay: `${delay}ms`, gridColumn: `span ${span}` }}
    >
      <div className="yv-pin box-border flex h-full flex-col overflow-hidden rounded-[16px] border border-hair bg-[image:var(--card)]">
        <div className="yv-cover relative overflow-hidden bg-[#0C1519]" style={{ aspectRatio: span === 2 ? '2 / 1' : '1 / 1' }}>
          <div className="yv-art2 absolute inset-0" aria-hidden="true">
            <ProjectCover
              cover={project.cover}
              accent={project.accent}
              eager={eager}
              sizes={span === 2 ? '(max-width: 759px) 80vw, (max-width: 1099px) 100vw, 600px' : '(max-width: 759px) 80vw, (max-width: 1099px) 50vw, 300px'}
            />
          </div>
          {placeholders && project.cover.type === 'motif' ? (
            <span className="absolute bottom-3 left-3.5 text-[12px] text-[#B5C2C4]" aria-hidden="true">
              {tp('shot')}
            </span>
          ) : null}
          {project.team ? (
            <span className="absolute top-3 left-3 inline-flex h-6.5 items-center gap-1.5 rounded-full border border-[rgba(245,247,242,0.28)] bg-[rgba(16,27,32,0.82)] px-2.5 text-[12px] font-medium text-paper">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="9" cy="8" r="3.5" />
                <path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5" />
                <circle cx="17" cy="9" r="2.6" />
                <path d="M16.5 14.6c2.6.2 4.5 1.9 5 4.9" />
              </svg>
              {t('team')}
            </span>
          ) : null}
          {project.ribbon ? (
            <span
              className="absolute top-6.5 -right-11 w-45 rotate-45 px-0 py-1.5 text-center text-[11px] font-semibold tracking-[0.08em] text-ink uppercase shadow-[0_4px_10px_rgba(0,0,0,0.3)]"
              style={{ background: RIBBON[project.ribbonTone ?? 'lime'] }}
            >
              {project.ribbon}
            </span>
          ) : null}
          <div className="yv-acts absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-4">
            {onDetails ? (
              <button
                type="button"
                onClick={open}
                className="yv-act yv-primary h-10.5 min-w-37.5 cursor-pointer rounded-full border-none bg-lime px-4.5 font-sans text-[14px] font-semibold text-ink [--focus:#C6F15B]"
              >
                {t('details')}
                {srLabel}
              </button>
            ) : null}
            {first ? (
              <ProjectLinkAnchor
                link={first}
                slug={project.slug}
                location="card"
                className="yv-act box-border inline-flex h-10.5 min-w-37.5 items-center justify-center rounded-full border border-[rgba(245,247,242,0.55)] bg-[rgba(16,27,32,0.72)] px-4.5 font-sans text-[14px] font-medium text-paper no-underline [--focus:#C6F15B]"
              />
            ) : null}
          </div>
        </div>
        <div className="flex flex-1 flex-col items-center gap-2 px-3.5 pt-4.5 pb-5 text-center">
          <Heading className="m-0 font-display text-[20px] font-semibold tracking-[-0.01em]">{project.title}</Heading>
          <span className="text-[13px] text-muted">{project.kind}</span>
          <ul role="list" className="mx-0 mt-1.5 mb-0 flex list-none flex-wrap items-center justify-center gap-1.5 p-0" aria-label="Technologies">
            {project.stack.slice(0, 6).map((item) => (
              <li key={item.label} className="flex" title={item.label}>
                {item.pill ? (
                  <span className="inline-flex h-6.5 items-center rounded-full border border-border px-2.5 text-[12px] text-muted">{item.label}</span>
                ) : (
                  <>
                    <StackCoin item={item} />
                    <span className="yv-sr">{item.label}</span>
                  </>
                )}
              </li>
            ))}
          </ul>
          {onDetails ? (
            <button
              type="button"
              onClick={open}
              className="yv-touch yv-btn mt-2.5 h-11 cursor-pointer items-center rounded-full border border-fg bg-transparent px-5 font-sans text-[15px] font-medium text-fg"
            >
              {t('details')}
              {srLabel}
            </button>
          ) : null}
        </div>
      </div>
    </Reveal>
  );
}
