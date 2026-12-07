'use client';

import { useTranslations } from 'next-intl';
import type { CSSProperties, ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { eventAttributes } from '@/lib/analytics';
import type { ProjectLink } from '@/lib/content/schemas';

type Props = {
  link: ProjectLink;
  slug: string;
  /** Où se trouve le lien (mesure d'audience). */
  location: 'card' | 'dialog';
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

/**
 * Lien d'un projet : l'étude de cas reste sur le site (adresse localisée), les autres liens
 * (site, code) ouvrent un nouvel onglet. Le libellé vient des messages, sauf `children`.
 */
export function ProjectLinkAnchor({ link, slug, location, className, style, children }: Props) {
  const t = useTranslations('projects.links');
  const tc = useTranslations('common');
  const label = children ?? t(link.kind);
  if (link.kind === 'caseStudy') {
    return (
      <Link
        href={{ pathname: '/projets/[slug]', params: { slug } }}
        {...eventAttributes('case_study_open', { slug, location })}
        className={className}
        style={style}
      >
        {label}
      </Link>
    );
  }
  return (
    <a href={link.href} target="_blank" rel="noopener" className={className} style={style}>
      {label}
      <span className="yv-sr"> {tc('newTab')}</span>
    </a>
  );
}
