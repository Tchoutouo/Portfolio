import type { ReactNode } from 'react';

/** Titre de section d'une étude de cas (CaseStudy.dc.html). */
export const h2Class = 'm-0 font-display text-[30px] font-semibold tracking-[-0.02em]';

/** Section de texte : titre et paragraphe (Contexte, Problème, Ce que j'en retiens). */
export function TextSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3.5">
      <h2 className={h2Class}>{title}</h2>
      <p className="m-0 text-[18px] leading-[1.7] text-muted">{children}</p>
    </div>
  );
}
