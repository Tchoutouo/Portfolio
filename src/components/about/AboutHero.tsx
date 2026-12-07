import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import type { Locale } from '@/i18n/routing';
import { eventAttributes } from '@/lib/analytics';
import { known } from '@/lib/content/missing';
import { getProfile } from '@/lib/content/resolve';
import { OnThisPage } from './OnThisPage';

type QuickLink = { key: string; href: string; label: string; external: boolean; primary?: boolean; event?: Record<string, string> };

/**
 * Présentation (Contact.dc.html, INTRO) : titre, deux paragraphes, repères (ville, langues,
 * disponibilité), liens rapides, puis « Sur cette page ». Le CV et Google Scholar manquent :
 * leur repère s'affiche en développement, le lien disparaît en production.
 */
export async function AboutHero() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations();
  const profile = getProfile(locale);

  const links: QuickLink[] = [];
  if (profile.cv !== null) {
    links.push({ key: 'cv', href: known(profile.cv) ?? '#', label: known(profile.cv) ? t('about.aCv') : profile.cv, external: false, primary: true, event: eventAttributes('cv_download', { location: 'about' }) });
  }
  links.push({ key: 'github', href: profile.github.href, label: 'GitHub', external: true });
  links.push({ key: 'linkedin', href: profile.linkedin.href, label: 'LinkedIn', external: true });
  if (profile.scholar !== null) {
    links.push({ key: 'scholar', href: known(profile.scholar) ?? '#', label: known(profile.scholar) ? 'Google Scholar' : profile.scholar, external: true });
  }

  return (
    <section className="yv-sec mx-auto flex max-w-300 flex-wrap items-start gap-x-18 gap-y-12 px-6 pt-16 pb-22">
      <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-6.5">
        <span className="yv-up text-[13px] font-semibold tracking-[0.1em] text-accent uppercase">{t('common.nav.about')}</span>
        <h1 className="yv-up m-0 font-display text-[clamp(40px,5vw,64px)] leading-[1.02] font-semibold tracking-[-0.03em] [animation-delay:60ms]">
          {t('about.aH1')}
        </h1>
        <p className="yv-up m-0 max-w-[36em] text-[19px] leading-[1.65] [animation-delay:140ms]">{t('about.aP1')}</p>
        <p className="yv-up m-0 max-w-[38em] text-[17px] leading-[1.7] text-muted [animation-delay:220ms]">{t('about.aP2')}</p>
        <dl className="yv-stack yv-up m-0 grid grid-cols-[repeat(3,minmax(0,1fr))] gap-x-6 gap-y-4 border-t border-hair pt-5.5 [animation-delay:300ms]">
          <Fact label={t('about.aBased')}>{t('about.aCity')}</Fact>
          <Fact label={t('about.aLangs')}>{t('about.aLangsV')}</Fact>
          <Fact label={t('about.aAvail')}>
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-lime" />
            {t('about.aAvailV')}
          </Fact>
        </dl>
        <div className="yv-up flex flex-wrap gap-2 [animation-delay:360ms]">
          {links.map((link) => (
            <a
              key={link.key}
              href={link.href}
              {...(link.external ? { target: '_blank', rel: 'noopener' } : {})}
              {...link.event}
              className="yv-qlink"
              style={link.primary ? { color: 'var(--link)', borderColor: 'var(--line)' } : undefined}
            >
              {link.label}
              {link.external ? <span className="yv-sr"> {t('common.newTab')}</span> : null}
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </a>
          ))}
        </div>
      </div>
      <OnThisPage />
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-[14px] text-muted">{label}</dt>
      <dd className="m-0 inline-flex items-center gap-2 text-[17px] font-medium">{children}</dd>
    </div>
  );
}
