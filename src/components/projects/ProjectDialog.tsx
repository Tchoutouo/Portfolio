'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, type MouseEvent } from 'react';
import { Link } from '@/i18n/navigation';
import type { ProjectView } from '@/lib/content/resolve';
import { ProjectCover } from './ProjectCover';
import { ProjectLinkAnchor } from './ProjectLinkAnchor';
import { StackCoin } from './StackLogo';

type Props = {
  project: ProjectView | null;
  open: boolean;
  onClose: () => void;
  /** Emplacements visibles (développement). */
  placeholders: boolean;
};

/**
 * Fenêtre « Détails » d'un projet (Home.dc.html, PROJECT DETAILS DIALOG), en <dialog> natif :
 * showModal() rend le reste de la page inerte et Échap la ferme. Toute fermeture (Échap,
 * bouton, clic sur le fond) passe par l'événement `close`, qui rend le focus au déclencheur.
 */
export function ProjectDialog({ project, open, onClose, placeholders }: Props) {
  const t = useTranslations('projects');
  const tp = useTranslations('placeholders');
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      element.showModal();
      closeButton.current?.focus();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  const handleClose = () => {
    if (open) onClose();
    const back = returnTo.current;
    returnTo.current = null;
    back?.focus();
  };

  // Un clic hors de la boîte atteint le <dialog> lui-même (son fond ::backdrop).
  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target !== event.currentTarget) return;
    const box = event.currentTarget.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (!inside) event.currentTarget.close();
  };

  return (
    <dialog ref={dialog} className="yv-dlg" aria-labelledby="yv-dlg-t" onClose={handleClose} onClick={handleClick}>
      {project ? (
        <>
          <div className="flex items-center justify-between gap-3 border-b border-hair py-3.5 pr-3.5 pl-6">
            <span className="text-[13px] text-muted">{project.kind}</span>
            <button
              ref={closeButton}
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label={t('closeDlg')}
              className="yv-x flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-border bg-transparent text-fg"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <div className="yv-dlg-body flex flex-col gap-5 px-8 pt-6 pb-8">
            <h3 id="yv-dlg-t" className="m-0 text-center font-display text-[30px] font-semibold tracking-[-0.02em]">
              {project.title}
            </h3>
            <div className="relative h-52.5 overflow-hidden rounded-[14px] border border-[#2A3A40] bg-[#0C1519]" aria-hidden="true">
              <ProjectCover cover={project.cover} accent={project.accent} variant="dialog" sizes="(max-width: 759px) 100vw, 720px" />
              {placeholders && project.cover.type === 'motif' ? (
                <span className="absolute bottom-3 left-4 text-[13px] text-[#B5C2C4]">{tp('shot')}</span>
              ) : null}
            </div>
            {project.summary ? <p className="m-0 text-center text-[17px] leading-[1.6] text-muted">{project.summary}</p> : null}
            {project.team ? <p className="m-0 text-center text-[15px] leading-[1.6]">{t('teamLine')}</p> : null}
            {project.role || project.metric ? (
              <div className="yv-stack grid grid-cols-[repeat(2,minmax(0,1fr))] gap-x-6 gap-y-3 [border-block:1px_solid_var(--hair)] px-0 py-4">
                {project.role ? (
                  <span className="flex flex-col gap-1">
                    <span className="text-[13px] text-muted">{t('role')}</span>
                    <span className="text-[16px] font-medium">{project.role}</span>
                  </span>
                ) : null}
                {project.metric ? (
                  <span className="flex flex-col gap-1">
                    <span className="text-[13px] text-muted">{t('keyPoint')}</span>
                    <span className="text-[16px] font-medium">
                      {project.metric} <span className="font-normal text-muted">{project.metricLabel}</span>
                    </span>
                  </span>
                ) : null}
              </div>
            ) : null}
            <div className="flex flex-col items-center gap-3.5">
              <span className="text-[15px] font-semibold">{t('skillsUsed')}</span>
              <ul className="m-0 flex list-none flex-wrap justify-center gap-2 p-0">
                {project.stack.map((item) => (
                  <li
                    key={item.label}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-hair bg-[var(--card)] text-[14px]"
                    style={{ padding: `0 14px 0 ${item.pill ? 14 : 6}px` }}
                  >
                    {item.pill ? null : <StackCoin item={item} size={28} iconSize={15} monoSize={10} />}
                    {item.label}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {project.links.map((link, i) => (
                <ProjectLinkAnchor
                  key={link.kind}
                  link={link}
                  slug={project.slug}
                  className="yv-btn box-border inline-flex h-12 items-center rounded-full px-5.5 text-[15px] no-underline"
                  style={
                    i === 0
                      ? { border: '1px solid #C6F15B', background: '#C6F15B', color: '#101B20', fontWeight: 600 }
                      : { border: '1px solid var(--fg)', background: 'transparent', color: 'var(--fg)', fontWeight: 500 }
                  }
                />
              ))}
              <Link href="/projets" className="yv-ul text-[15px] font-medium text-link">
                {t('allProjects')}
              </Link>
            </div>
          </div>
        </>
      ) : null}
    </dialog>
  );
}
