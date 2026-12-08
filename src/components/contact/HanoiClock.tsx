'use client';

import { useSyncExternalStore } from 'react';

/** Hanoï vit à UTC+7 toute l'année (pas d'heure d'été). */
const UTC_OFFSET_HOURS = 7;

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * Heure locale « 10:04 », sur 24 heures dans les deux langues comme dans la maquette. Calculée
 * par décalage, sans Intl : le premier format Intl de la page charge les données de langue
 * (≈ 15 ms), juste pendant l'hydratation.
 */
function now(): string {
  const hanoi = new Date(Date.now() + UTC_OFFSET_HOURS * 3_600_000);
  return `${pad(hanoi.getUTCHours())}:${pad(hanoi.getUTCMinutes())}`;
}

// Relecture toutes les 20 secondes : la minute affichée change au plus 20 s en retard.
function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 20_000);
  return () => window.clearInterval(timer);
}

type HanoiClockProps = { city: string; label: string };

/**
 * Pastille « Hanoï · 10:04 (UTC+7) ». Le serveur rend « --:-- » (le HTML ne dépend pas de
 * l'heure du build ni de la requête), le navigateur met l'heure juste après l'hydratation.
 */
export function HanoiClock({ city, label }: HanoiClockProps) {
  const time = useSyncExternalStore(subscribe, now, () => null);
  return (
    <span className="inline-flex h-7.5 items-center gap-2 rounded-full border border-hair px-3 text-[13px] whitespace-nowrap text-muted">
      <span className="yv-beat h-2 w-2 rounded-full bg-lime" aria-hidden="true" />
      <span className="yv-sr">{label} </span>
      {city} ·{' '}
      <b className="font-semibold text-fg">
        <time dateTime={time ?? undefined}>{time ?? '--:--'}</time>
      </b>{' '}
      {`(UTC+${UTC_OFFSET_HOURS})`}
    </span>
  );
}
