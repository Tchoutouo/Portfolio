'use client';

import { useRef, type PointerEvent, type ReactNode } from 'react';

/**
 * Section de présentation : le logo Y suit le pointeur (--tx, --ty de -1 à 1 sur [data-art]),
 * comme heroMove dans Home.dc.html ; rien ne bouge sous prefers-reduced-motion.
 */
export function HeroParallax({ className, children }: { className?: string; children: ReactNode }) {
  const reduce = useRef<MediaQueryList | null>(null);

  const art = (event: PointerEvent<HTMLElement>) => event.currentTarget.querySelector<HTMLElement>('[data-art]');

  const move = (event: PointerEvent<HTMLElement>) => {
    reduce.current ??= window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.current.matches) return;
    const target = art(event);
    if (!target) return;
    const box = target.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (event.clientX - (box.left + box.width / 2)) / (box.width * 0.9)));
    const y = Math.max(-1, Math.min(1, (event.clientY - (box.top + box.height / 2)) / (box.height * 0.9)));
    target.style.setProperty('--tx', x.toFixed(3));
    target.style.setProperty('--ty', y.toFixed(3));
  };

  const leave = (event: PointerEvent<HTMLElement>) => {
    const target = art(event);
    target?.style.setProperty('--tx', '0');
    target?.style.setProperty('--ty', '0');
  };

  return (
    <section className={className} onPointerMove={move} onPointerLeave={leave}>
      {children}
    </section>
  );
}
