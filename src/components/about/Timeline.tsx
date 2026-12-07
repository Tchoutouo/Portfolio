import { getLocale, getTranslations } from 'next-intl/server';
import { Reveal } from '@/components/ui/Reveal';
import { SectionTitle } from '@/components/ui/SectionTitle';
import type { Locale } from '@/i18n/routing';
import { getCareer, type TimelineEntryView } from '@/lib/content/resolve';
import { TimelineProgress } from './TimelineProgress';

type Side = 'research' | 'experience';

/** Pastille de la rangée : moitié recherche, moitié expérience quand les deux colonnes sont remplies. */
function dotColor(left?: TimelineEntryView, right?: TimelineEntryView): string {
  if (left && right) return 'linear-gradient(90deg, var(--research) 50%, #F47721 50%)';
  return left ? 'var(--research)' : '#F47721';
}

/**
 * Parcours (Contact.dc.html, TIMELINE) : la recherche à gauche, les expériences à droite,
 * `research[i]` et `experience[i]` sur une même rangée. Sous 760 px, les entrées s'empilent
 * le long de la ligne, à gauche.
 */
export async function Timeline() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('about');
  const { research, experience } = getCareer(locale);
  const rows = Array.from({ length: Math.max(research.length, experience.length) }, (_, i) => ({
    left: research.at(i),
    right: experience.at(i),
  }));

  return (
    <section id="parcours" aria-labelledby="parcours-titre" className="yv-sec mx-auto flex max-w-300 flex-col gap-9 px-6 pt-8 pb-24">
      <div className="flex flex-col items-center gap-4 text-center">
        <SectionTitle id="parcours-titre" title={t('tlTitle')} intro={t('tlIntro')} />
      </div>
      <div className="yv-tlhead grid grid-cols-[minmax(0,1fr)_72px_minmax(0,1fr)] items-end">
        <span className="flex w-full max-w-120 flex-col items-end gap-1 justify-self-end">
          <span className="inline-flex items-center gap-2.5 font-display text-[22px] font-semibold text-[var(--research)]">
            <span aria-hidden="true" className="h-3 w-3 rounded-full bg-[var(--research)]" />
            {t('research')}
          </span>
          <span className="text-[14px] text-muted">{t('researchSub')}</span>
        </span>
        <span />
        <span className="flex max-w-120 flex-col gap-1">
          <span className="inline-flex items-center gap-2.5 font-display text-[22px] font-semibold text-accent">
            <span aria-hidden="true" className="h-3 w-3 rounded-[3px] bg-[#F47721]" />
            {t('exp')}
          </span>
          <span className="text-[14px] text-muted">{t('expSub')}</span>
        </span>
      </div>
      <div data-tl="" className="relative flex flex-col gap-7">
        <TimelineProgress />
        {rows.map(({ left, right }) => (
          <Reveal key={`${left?.id ?? '-'}|${right?.id ?? '-'}`} fade={false} className="yv-tlrow yv-tlgrid">
            {left ? <TimelineCard entry={left} side="research" category={t('research')} /> : null}
            <span className="yv-tlC" aria-hidden="true">
              <span className="yv-dot" style={{ background: dotColor(left, right) }} />
            </span>
            {right ? <TimelineCard entry={right} side="experience" category={t('expOne')} /> : null}
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/** Une entrée : date (si connue), catégorie, titre, organisme, texte et étiquettes. */
function TimelineCard({ entry, side, category }: { entry: TimelineEntryView; side: Side; category: string }) {
  const research = side === 'research';
  return (
    <article className={`yv-tlcard ${research ? 'yv-tlL' : 'yv-tlR'}`}>
      <span className={research ? 'yv-tick-l' : 'yv-tick-r'} aria-hidden="true" />
      <span className="yv-tlmeta flex flex-wrap items-center gap-2">
        {entry.date ? (
          <span
            className="yv-tldate inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold"
            style={research ? { background: 'var(--research)', color: 'var(--researchFg)' } : { background: '#F47721', color: '#101B20' }}
          >
            {entry.date}
          </span>
        ) : null}
        {/* Lue au lecteur d'écran ; affichée quand les colonnes s'empilent (about.css). */}
        <span className="yv-cat-sm">{category}</span>
      </span>
      <h3 className="m-0 font-display text-[19px] leading-[1.3] font-semibold">{entry.title}</h3>
      <span className="text-[14px] text-muted">{entry.org}</span>
      {entry.text ? <p className="m-0 text-[15px] leading-[1.6]">{entry.text}</p> : null}
      {entry.tags.length > 0 ? (
        <ul role="list" className="m-0 mt-0.5 flex list-none flex-wrap gap-1.5 p-0">
          {entry.tags.map((tag) => (
            <li key={tag} className="inline-flex h-6.5 items-center rounded-full border border-border px-2.5 text-[12px] text-muted">
              {tag}
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}
