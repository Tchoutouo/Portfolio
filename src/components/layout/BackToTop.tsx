'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

/** Défilement à partir duquel le bouton apparaît (maquette : 640 px). */
const THRESHOLD = 640;

/** Bouton de retour en haut : son anneau suit la progression de lecture (--p, de 0 à 1). */
export function BackToTop() {
  const t = useTranslations('common');
  const [show, setShow] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setShow(y > THRESHOLD);
      button.current?.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(3) : '0');
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  const toTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    // Le focus revient en tête de page, sur le logo, comme dans la maquette.
    document.querySelector<HTMLElement>('.yv-navwrap a')?.focus({ preventScroll: true });
  };

  return (
    <button
      ref={button}
      type="button"
      className="yv-top"
      data-show={show ? 'true' : 'false'}
      onClick={toTop}
      aria-label={t('toTop')}
      title={t('toTop')}
    >
      <svg className="yv-top-ring" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="23" pathLength={100} />
      </svg>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 19V5M6 11l6-6 6 6" />
      </svg>
    </button>
  );
}
