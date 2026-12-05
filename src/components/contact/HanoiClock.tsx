'use client';

import { useSyncExternalStore } from 'react';

const formats = new Map<string, Intl.DateTimeFormat>();

/** Heure locale « 10:04 », sur 24 heures dans les deux langues comme dans la maquette. */
function now(timeZone: string): string {
  try {
    let format = formats.get(timeZone);
    if (!format) {
      format = new Intl.DateTimeFormat('fr-FR', { timeZone, hour: '2-digit', minute: '2-digit' });
      formats.set(timeZone, format);
    }
    return format.format(new Date());
  } catch {
    return '--:--';
  }
}

// Relecture toutes les 20 secondes : la minute affichée change au plus 20 s en retard.
function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 20_000);
  return () => window.clearInterval(timer);
}

type HanoiClockProps = { timeZone: string; city: string; label: string };

/**
 * Pastille « Hanoï · 10:04 (UTC+7) ». Le serveur rend « --:-- » (le HTML ne dépend pas de
 * l'heure du build ni de la requête), le navigateur met l'heure juste après l'hydratation.
 */
export function HanoiClock({ timeZone, city, label }: HanoiClockProps) {
  const time = useSyncExternalStore(
    subscribe,
    () => now(timeZone),
    () => null,
  );
  return (
    <span className="inline-flex h-7.5 items-center gap-2 rounded-full border border-hair px-3 text-[13px] whitespace-nowrap text-muted">
      <span className="yv-beat h-2 w-2 rounded-full bg-lime" aria-hidden="true" />
      <span className="yv-sr">{label} </span>
      {city} ·{' '}
      <b className="font-semibold text-fg">
        <time dateTime={time ?? undefined}>{time ?? '--:--'}</time>
      </b>{' '}
      (UTC+7)
    </span>
  );
}
