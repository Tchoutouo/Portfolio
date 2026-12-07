import type { Tone } from '@/lib/content/schemas';
import { h2Class } from './Section';

export type Step = { title: string; text: string | null; tone: Tone };

/** Couleur des pastilles d'étape, comme les bordures du schéma d'architecture. */
const TONE_COLOR: Record<Exclude<Tone, 'plain'>, string> = { data: '#00C9D8', ai: '#C6F15B', app: '#F47721' };

/** Démarche (CaseStudy.dc.html) : étapes numérotées, pastille colorée selon leur nature. */
export function StepsList({ title, steps }: { title: string; steps: Step[] }) {
  return (
    <div className="flex flex-col gap-4.5">
      <h2 className={h2Class}>{title}</h2>
      <ol role="list" className="m-0 flex list-none flex-col p-0">
        {steps.map((step, i) => {
          const color = step.tone === 'plain' ? null : TONE_COLOR[step.tone];
          return (
            <li key={step.title} className="grid grid-cols-[48px_minmax(0,1fr)] gap-4 border-t border-border py-5">
              <span
                className="box-border flex h-9 w-9 items-center justify-center rounded-full font-display text-[16px] font-semibold"
                style={{
                  background: color ?? 'transparent',
                  color: color ? '#101B20' : 'var(--fg)',
                  border: `1.5px solid ${color ?? 'var(--border)'}`,
                }}
              >
                {i + 1}
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-[18px] font-semibold">{step.title}</span>
                {step.text ? <span className="text-[16px] leading-[1.6] text-muted">{step.text}</span> : null}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
