'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

type RevealTag = 'div' | 'article' | 'section' | 'li';

type RevealProps = {
  as?: RevealTag;
  id?: string;
  className?: string;
  style?: CSSProperties;
  /** Fondu de l'élément lui-même (yv-rv). Sans : seuls ses enfants s'animent, d'après data-in. */
  fade?: boolean;
  children?: ReactNode;
} & Record<`data-${string}`, string | number | undefined>;

let observer: IntersectionObserver | null = null;

/** Un seul observateur pour toute la page, comme dans la maquette (marge basse de 6 %). */
function getObserver(): IntersectionObserver {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute('data-in', '');
        observer?.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -6% 0px' },
  );
  return observer;
}

/**
 * Apparition au défilement : `yv-rv` ne masque le contenu que sous `[data-motion]`, posé par
 * le script de tête quand le JavaScript tourne sans préférence de mouvement réduit (base.css).
 * L'élément reçoit `data-in` à son entrée dans l'écran (`yv-in` sert déjà aux champs de formulaire).
 * Au premier chargement, le script de tête s'en charge avant l'hydratation, grâce au marqueur
 * `data-rv` (d'où suppressHydrationWarning) ; l'observateur d'ici prend le relais pour les
 * éléments montés ensuite, lors d'une navigation dans le site.
 */
export function Reveal({ as: Tag = 'div', className, fade = true, ...props }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || element.hasAttribute('data-in') || !('IntersectionObserver' in window)) return;
    const io = getObserver();
    io.observe(element);
    return () => io.unobserve(element);
  }, []);

  const classes = [fade ? 'yv-rv' : null, className].filter(Boolean).join(' ');
  return <Tag ref={ref as never} className={classes || undefined} data-rv="" suppressHydrationWarning {...props} />;
}
