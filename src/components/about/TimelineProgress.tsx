'use client';

import { useEffect, useRef } from 'react';

/**
 * Ligne centrale du parcours : le rail, et son remplissage qui suit la lecture
 * (Contact.dc.html, _progress). Une rangée compte comme lue quand elle passe à 62 % de la
 * hauteur de l'écran ; la part lue est écrite dans --p, sur le conteneur du parcours.
 * Sans JavaScript ou en mouvement réduit, la ligne reste pleine (about.css).
 */
export function TimelineProgress() {
  const fill = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = fill.current?.parentElement;
    if (!box || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = box.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (window.innerHeight * 0.62 - rect.top) / Math.max(1, rect.height)));
      box.style.setProperty('--p', p.toFixed(4));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <span className="yv-tlline" aria-hidden="true" />
      <span ref={fill} className="yv-tlline yv-tlfill" data-tlfill="" aria-hidden="true" />
    </>
  );
}
