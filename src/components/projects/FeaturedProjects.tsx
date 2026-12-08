import { getLocale, getTranslations } from 'next-intl/server';
import { Reveal } from '@/components/ui/Reveal';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { SHOW_PLACEHOLDERS } from '@/lib/content/missing';
import { getHome } from '@/lib/content/resolve';
import { FeaturedGrid } from './FeaturedGrid';

/** Section #travaux de l'accueil : cinq projets phares et un renvoi vers la page Projets. */
export async function FeaturedProjects() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('home');
  const { featured, otherProjects, stats } = getHome(locale);
  const total = stats.find((stat) => stat.key === 'projects');

  return (
    <section id="travaux" className="relative" aria-labelledby="travaux-titre">
      <div className="yv-sec mx-auto flex max-w-300 flex-col gap-9 px-6 py-24">
        <div className="flex flex-col items-center gap-4.5 text-center">
          <SectionTitle id="travaux-titre" title={t('featTitle')} intro={t('featIntro')} />
        </div>
        <FeaturedGrid projects={featured} placeholders={SHOW_PLACEHOLDERS}>
          <Reveal className="yv-pcard min-w-0 [transition-delay:160ms]">
            <Link href="/projets" className="block h-full text-fg no-underline">
              <div className="yv-pin box-border flex h-full flex-col gap-4 rounded-[16px] border border-dashed border-line bg-[image:var(--card)] px-5.5 py-6.5">
                <span className="text-[13px] font-semibold tracking-[0.08em] text-accent uppercase">{t('allPage')}</span>
                {total ? (
                  <span className="flex items-baseline gap-2.5">
                    <span className="font-display text-[64px] leading-none font-bold tracking-[-0.03em]">
                      {total.plus ? '+' : ''}
                      {total.value}
                    </span>
                    <span className="text-[16px] text-muted">{t('allTotal')}</span>
                  </span>
                ) : null}
                <span className="text-[15px] leading-[1.55] text-muted">{t('allText')}</span>
                <ul role="list" className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label={t('allOthers')}>
                  {otherProjects.map((project) => (
                    <li key={project.slug} className="inline-flex h-6.5 items-center rounded-full border border-border px-2.5 text-[12px] text-muted">
                      {project.title}
                    </li>
                  ))}
                </ul>
                <span className="mt-auto inline-flex items-center gap-2 text-[16px] font-semibold text-link">
                  {t('allSee')}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
              </div>
            </Link>
          </Reveal>
        </FeaturedGrid>
        <span className="yv-show-sm -mt-5 justify-center text-[14px] text-muted">{t('swipe')}</span>
      </div>
    </section>
  );
}
