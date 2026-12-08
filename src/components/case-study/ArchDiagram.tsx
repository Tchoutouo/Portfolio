import type { Tone } from '@/lib/content/schemas';
import { h2Class } from './Section';

export type ArchNode = { label: string; sub: string | null; tone: Tone };

type Props = { title: string; rows: ArchNode[][]; note: string | null };

/**
 * Schéma d'architecture (CaseStudy.dc.html) : des étapes de haut en bas, reliées par des
 * flèches. Liste ordonnée d'étapes (la maquette empile des <div>) : l'ordre se lit aussi à l'oral.
 */
export function ArchDiagram({ title, rows, note }: Props) {
  return (
    <div className="flex flex-col gap-4.5">
      <h2 className={h2Class}>{title}</h2>
      <figure className="m-0 flex flex-col gap-2.5 rounded-[20px] border border-hair bg-[image:var(--card)] p-6">
        <ol role="list" className="m-0 flex list-none flex-col gap-2.5 p-0">
          {rows.map((row, i) => (
            <li key={row.map((node) => node.label).join('|')} className="flex flex-col gap-2.5">
              {i > 0 ? (
                <div className="cs-down" aria-hidden="true">
                  <svg width="18" height="22" viewBox="0 0 18 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 2v17M3 13l6 6 6-6" />
                  </svg>
                </div>
              ) : null}
              <ul role="list" className="cs-arch-row m-0 list-none p-0">
                {row.map((node) => (
                  <li key={node.label} className="cs-node" data-tone={node.tone}>
                    <span className="text-[15px] font-semibold">{node.label}</span>
                    {node.sub ? <span className="text-[13px] leading-[1.4] text-muted">{node.sub}</span> : null}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        {note ? <figcaption className="mt-1.5 text-center text-[13px] text-muted">{note}</figcaption> : null}
      </figure>
    </div>
  );
}
