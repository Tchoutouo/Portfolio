import { getLocale, getTranslations } from 'next-intl/server';
import { StackCoin } from '@/components/projects/StackLogo';
import { Icon } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Reveal';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { getHome } from '@/lib/content/resolve';

/** Section #services : cinq services, puis une carte qui invite à écrire (vers #message). */
export async function Services() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('home');
  const tc = await getTranslations('common');
  const { services } = getHome(locale);

  return (
    <section id="services" aria-labelledby="services-titre" className="yv-sec mx-auto flex max-w-300 flex-col gap-10 px-6 pt-10 pb-24">
      <div className="flex flex-col items-center gap-4.5 text-center">
        <SectionTitle id="services-titre" title={tc('nav.services')} intro={t('svcIntro')} />
      </div>
      <div className="yv-sgrid grid grid-cols-[repeat(3,minmax(0,1fr))] gap-6">
        {services.map((service, index) => (
          <Reveal key={service.id} as="article" className="yv-svc min-w-0" style={{ transitionDelay: `${(index % 3) * 80}ms` }}>
            <div className="yv-pin box-border flex h-full flex-col gap-3.5 rounded-[18px] border border-hair bg-[image:var(--card)] p-6.5">
              <div className="flex items-center justify-between" aria-hidden="true">
                <span className="flex h-13 w-13 items-center justify-center rounded-[14px] bg-coin text-accent shadow-[inset_0_0_0_1px_var(--hair)]">
                  <Icon name={service.icon} size={26} />
                </span>
                <span className="font-display text-[15px] font-bold text-muted">{String(index + 1).padStart(2, '0')}</span>
              </div>
              <h3 className="m-0 font-display text-[22px] font-semibold tracking-[-0.01em]">{service.title}</h3>
              <p className="m-0 text-[15px] leading-[1.6] text-muted">{service.text}</p>
              <ul role="list" className="m-0 flex list-none flex-col gap-2 p-0">
                {service.items.map((item) => (
                  <li key={item} className="grid grid-cols-[18px_minmax(0,1fr)] gap-2 text-[15px] leading-[1.45]">
                    <Icon name="chk" size={16} className="mt-0.5 text-link" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              {service.proof ? (
                <span className="border-t border-hair pt-2.5 text-[13px] leading-[1.5] text-muted">
                  {t('examples')} {service.proof}
                </span>
              ) : null}
              {service.logos.length > 0 ? (
                <ul role="list" className="mx-0 mt-auto mb-0 flex list-none flex-wrap gap-1.5 p-0" aria-label="Technologies">
                  {service.logos.map((logo) => (
                    <li key={logo.label} className="flex" title={logo.label}>
                      <StackCoin item={logo} size={30} iconSize={15} monoSize={10} />
                      <span className="yv-sr">{logo.label}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </Reveal>
        ))}
        <Reveal as="article" className="yv-svc min-w-0" style={{ transitionDelay: '160ms' }}>
          <div className="yv-pin box-border flex h-full flex-col gap-4 rounded-[18px] border border-line bg-[image:var(--card)] p-7">
            <span className="inline-flex h-7.5 items-center gap-2 self-start rounded-full border border-hair px-3 text-[13px] font-medium">
              <span className="h-2 w-2 rounded-full bg-lime" aria-hidden="true" />
              {t('avail')}
            </span>
            <h3 className="m-0 font-display text-[26px] leading-[1.15] font-semibold tracking-[-0.02em]">{t('svcCtaTitle')}</h3>
            <p className="m-0 text-[15px] leading-[1.6] text-muted">{t('svcCtaText')}</p>
            <div className="mt-auto flex flex-wrap gap-2.5">
              <a
                href="#message"
                className="yv-btn yv-primary inline-flex h-12 items-center rounded-full bg-lime px-5.5 text-[15px] font-semibold text-ink no-underline"
              >
                {t('writeMsg')}
              </a>
              <Link
                href="/projets"
                className="yv-btn box-border inline-flex h-12 items-center rounded-full border border-fg px-5.5 text-[15px] font-medium text-fg no-underline"
              >
                {t('seeProjects')}
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
