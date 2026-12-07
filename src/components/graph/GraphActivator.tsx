'use client';

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import type { GraphData } from './types';

type GraphActivatorProps = {
  header: ReactNode;
  /** Liste par domaine des petits écrans. */
  mobile: ReactNode;
  /** Graphe statique rendu par le serveur, affiché jusqu'au chargement du graphe vivant. */
  children: ReactNode;
  data: GraphData;
};

/**
 * Section #relations. Le code du graphe vivant n'est téléchargé que lorsque le graphe arrive
 * à 600 px de l'écran ; sur téléphone, le graphe est masqué et ne se charge jamais.
 */
export function GraphActivator({ header, mobile, children, data }: GraphActivatorProps) {
  const desktop = useRef<HTMLDivElement>(null);
  const [Interactive, setInteractive] = useState<ComponentType<{ data: GraphData }> | null>(null);
  /** Commande qui avait le focus dans le graphe statique, à retrouver dans le graphe vivant. */
  const focusKey = useRef<string | null>(null);

  useEffect(() => {
    const element = desktop.current;
    if (!element || !('IntersectionObserver' in window)) return;
    let cancelled = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        void import('./GraphInteractive')
          .then((module) => {
            if (cancelled) return;
            const active = document.activeElement;
            focusKey.current =
              active instanceof HTMLElement && element.contains(active) ? (active.dataset.focusKey ?? null) : null;
            setInteractive(() => module.GraphInteractive);
          })
          // Module injoignable (réseau coupé, nouvelle version en ligne) : le graphe statique reste,
          // sans erreur.
          .catch(() => undefined);
      },
      { rootMargin: '600px' },
    );
    observer.observe(element);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, []);

  // Le graphe vivant remplace le statique : le focus revient sur la même commande.
  useEffect(() => {
    const key = focusKey.current;
    if (!Interactive || !key) return;
    focusKey.current = null;
    desktop.current?.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
  }, [Interactive]);

  return (
    <section
      id="relations"
      aria-labelledby="relations-titre"
      data-graph={Interactive ? 'interactive' : 'static'}
      className="yv-sec mx-auto flex max-w-300 flex-col gap-8 px-6 pt-10 pb-24"
    >
      {header}
      <div ref={desktop} className="yv-hide-sm flex flex-col gap-4">
        {Interactive ? <Interactive data={data} /> : children}
      </div>
      {mobile}
    </section>
  );
}
