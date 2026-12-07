import { getLocale, getTranslations } from 'next-intl/server';
import { Reveal } from '@/components/ui/Reveal';
import { SectionTitle } from '@/components/ui/SectionTitle';
import type { Locale } from '@/i18n/routing';
import type { Education as EducationEntry } from '@/lib/content/schemas';
import { getCareer } from '@/lib/content/resolve';

/** Couleurs de l'étiquette et de l'anneau selon l'état du cursus (Contact.dc.html : edu). */
const STATUS: Record<EducationEntry['status'], { chipBg: string; chipFg: string; ring: string }> = {
  done: { chipBg: '#C6F15B', chipFg: '#101B20', ring: 'var(--accent)' },
  ongoing: { chipBg: 'var(--research)', chipFg: 'var(--researchFg)', ring: 'var(--research)' },
  year: { chipBg: '#F47721', chipFg: '#101B20', ring: '#F47721' },
};

/** Formations (Contact.dc.html, EDUCATION) : quatre cursus reliés par un rail. */
export async function Education() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('about');
  const { education } = getCareer(locale);

  return (
    <section id="formations" aria-labelledby="formations-titre" className="yv-sec mx-auto flex max-w-300 flex-col gap-10 px-6 pt-8 pb-24">
      <div className="flex flex-col items-center gap-4 text-center">
        <SectionTitle id="formations-titre" title={t('edTitle')} intro={t('edIntro')} />
      </div>
      <div className="relative">
        <span className="yv-edrail" aria-hidden="true" />
        <ol role="list" className="yv-edgrid relative m-0 list-none p-0">
          {education.map((item, i) => {
            const status = STATUS[item.status];
            return (
              <Reveal as="li" key={item.id} className="flex min-w-0 flex-col items-center gap-4" style={{ transitionDelay: `${i * 90}ms` }}>
                <span
                  aria-hidden="true"
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--bg)]"
                  style={{ boxShadow: `inset 0 0 0 2px ${status.ring}`, color: status.ring }}
                >
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 9l10-5 10 5-10 5-10-5z" />
                    <path d="M6 11v5c2 1.6 4 2.4 6 2.4s4-.8 6-2.4v-5" />
                    <path d="M22 9v6" />
                  </svg>
                </span>
                <div className="yv-edcard">
                  <span
                    className="inline-flex h-6 items-center self-start rounded-full px-2.5 text-[12px] font-semibold"
                    style={{ background: status.chipBg, color: status.chipFg }}
                  >
                    {item.statusLabel}
                  </span>
                  <h3 className="m-0 font-display text-[18px] leading-[1.3] font-semibold">{item.title}</h3>
                  <span className="text-[15px] leading-[1.5]">{item.school}</span>
                  {item.place ? <span className="text-[14px] text-muted">{item.place}</span> : null}
                  {item.note ? <span className="border-t border-hair pt-2 text-[14px] leading-[1.5] text-muted">{item.note}</span> : null}
                </div>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
