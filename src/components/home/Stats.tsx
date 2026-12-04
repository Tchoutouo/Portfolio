import { getTranslations } from 'next-intl/server';
import type { Stat } from '@/lib/content/schemas';

const LABEL = { years: 'stYears', projects: 'stProjects', papers: 'stPapers' } as const;

/**
 * Les trois chiffres de la présentation, chacun avec sa veilleuse : un halo orange qui
 * s'allume et s'éteint en 6 s, décalé de 2 s d'un chiffre à l'autre (home.css).
 */
export async function Stats({ stats }: { stats: Stat[] }) {
  const t = await getTranslations('home');
  return (
    <dl className="yv-up yv-stats m-0 max-w-145 bg-[var(--statBg)] [animation-delay:740ms]">
      {stats.map((stat, i) => (
        <div
          key={stat.key}
          className="yv-stat"
          data-first={i === 0 ? 'true' : 'false'}
          style={{ '--d': `${i * 2}s` } as React.CSSProperties}
        >
          <dt>{t(LABEL[stat.key])}</dt>
          <dd>
            <span className="yv-veille" aria-hidden="true" />
            <span className="yv-snum">
              <span className="yv-plus">{stat.plus ? '+' : ''}</span>
              {stat.value}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
