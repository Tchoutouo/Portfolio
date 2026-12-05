import type { ReactNode } from 'react';
import { GraphMotif } from '@/components/ui/GraphMotif';

type Props = {
  eyebrow: string;
  title: string;
  text: string;
  /** Boutons : la sortie principale d'abord. */
  actions: ReactNode;
  /** Liens vers les autres pages, sous les boutons. */
  more?: ReactNode;
};

/**
 * Pages 404 et d'erreur, absentes des maquettes : l'en-tête de page des autres pages (sourcil,
 * grand titre, introduction), puis les sorties, à côté de la tuile à motif du blog.
 */
export function StatusPanel({ eyebrow, title, text, actions, more }: Props) {
  return (
    <section className="mx-auto grid max-w-300 items-center gap-12 px-6 pt-16 pb-26 min-[900px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="flex flex-col items-start gap-5.5">
        <span className="text-[13px] font-semibold tracking-[0.1em] text-accent uppercase">{eyebrow}</span>
        <h1 className="m-0 font-display text-[clamp(44px,6vw,80px)] leading-none font-semibold tracking-[-0.035em]">{title}</h1>
        <p className="m-0 max-w-[34em] text-[clamp(18px,1.6vw,21px)] leading-[1.55] text-muted">{text}</p>
        <div className="mt-1.5 flex flex-wrap gap-3">{actions}</div>
        {more}
      </div>
      <div aria-hidden="true" className="relative hidden aspect-[4/3] overflow-hidden rounded-[20px] border border-[#2a3a40] bg-[#0c1519] min-[900px]:block">
        <GraphMotif color="#F47721" />
      </div>
    </section>
  );
}

/** Bouton principal (lien ou bouton) des pages 404 et d'erreur. */
export const primaryAction =
  'yv-btn yv-primary inline-flex h-12 cursor-pointer items-center rounded-full border-none bg-lime px-5.5 font-sans text-[15px] font-semibold text-ink no-underline [--focus:#C6F15B]';
/** Bouton secondaire, au contour (research.css : .pg-btn). */
export const secondaryAction = 'pg-btn h-12 px-5.5 text-[15px]';
