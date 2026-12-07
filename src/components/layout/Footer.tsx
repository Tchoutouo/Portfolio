import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/Icon';
import { LogoY } from '@/components/ui/LogoY';
import { Link } from '@/i18n/navigation';
import { eventAttributes } from '@/lib/analytics';
import { known } from '@/lib/content/missing';
import { getProfile } from '@/lib/content/resolve';
import type { IconName } from '@/lib/icons';

// Logos absents du sprite des maquettes, repris tels quels du pied de page de Home.dc.html.
const TAILWIND_PATH = 'M12.001,4.8c-3.2,0-5.2,1.6-6,4.8c1.2-1.6,2.6-2.2,4.2-1.8c0.913,0.228,1.565,0.89,2.288,1.624 C13.666,10.618,15.027,12,18.001,12c3.2,0,5.2-1.6,6-4.8c-1.2,1.6-2.6,2.2-4.2,1.8c-0.913-0.228-1.565-0.89-2.288-1.624 C16.337,6.182,14.976,4.8,12.001,4.8z M6.001,12c-3.2,0-5.2,1.6-6,4.8c1.2-1.6,2.6-2.2,4.2-1.8c0.913,0.228,1.565,0.89,2.288,1.624 c1.177,1.194,2.538,2.576,5.512,2.576c3.2,0,5.2-1.6,6-4.8c-1.2,1.6-2.6,2.2-4.2,1.8c-0.913-0.228-1.565-0.89-2.288-1.624 C10.337,13.382,8.976,12,6.001,12z';
const SCHOLAR_PATH = 'M5.242 13.769L0 9.5 12 0l12 9.5-5.242 4.269C17.548 11.249 14.978 9.5 12 9.5c-2.977 0-5.548 1.748-6.758 4.269zM12 10a7 7 0 1 0 0 14 7 7 0 0 0 0-14z';

const STACK: { label: string; icon?: IconName; color: string }[] = [
  { label: 'Next.js', icon: 'nextdotjs', color: '#F5F7F2' },
  { label: 'React', icon: 'react', color: '#61DAFB' },
  { label: 'TypeScript', icon: 'typescript', color: '#4F9BE8' },
  { label: 'Tailwind CSS', color: '#38BDF8' },
  { label: 'Docker', icon: 'docker', color: '#2496ED' },
];

/**
 * Pied de page (Home.dc.html, footer) : couleurs fixes, sombre dans les deux thèmes.
 * Google Scholar et le CV n'apparaissent qu'une fois leur adresse connue. En développement, leur
 * emplacement reste visible : lien inerte, avec l'emplacement en texte (CV) ou en info-bulle (Scholar).
 */
export function Footer() {
  const t = useTranslations('footer');
  const tc = useTranslations('common');
  const locale = useLocale() as 'fr' | 'en';
  const profile = getProfile(locale);
  const email = known(profile.proEmail) ?? profile.contactEmail;
  const year = new Date().getFullYear();

  return (
    <footer className="yv-foot border-t border-[#2A3A40] bg-[#0C1519] text-[#B5C2C4] [--focus:#C6F15B] [--footHi:#F5F7F2]">
      <div className="yv-fgrid mx-auto grid max-w-300 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-10 px-6 pt-14 pb-10">
        <div className="yv-fcol yv-fleft flex flex-col items-start gap-3.5">
          <Link href="/" aria-label={`YVALTT, ${tc('home')}`} className="yv-fsoc yv-flogo inline-flex items-center gap-2.5 text-paper no-underline">
            <LogoY size={32} />
            <span className="font-display text-[20px] font-bold tracking-[0.01em]">YVALTT</span>
          </Link>
          <p className="m-0 max-w-[30ch] text-[14px] leading-[1.6]">{t('tag')}</p>
          <span className="inline-flex h-7 items-center gap-2 rounded-full border border-[#2A3A40] px-3 text-[12.5px] text-[#DDE3E0]">
            <span className="yv-beat h-[7px] w-[7px] rounded-full bg-lime" aria-hidden="true" />
            {t('avail')}
          </span>
        </div>
        <div className="yv-fcol yv-fmid flex flex-col items-center gap-3 text-center">
          <span className="text-[12px] font-semibold tracking-[0.12em] text-orange uppercase">{t('kicker')}</span>
          <p className="m-0 font-display text-[18px] font-medium text-paper">{t('built')}</p>
          <ul role="list" aria-label={t('stack')} className="m-0 flex max-w-110 list-none flex-wrap justify-center gap-2 p-0">
            {STACK.map((item) => (
              <li key={item.label} className="yv-fchip">
                {item.icon ? (
                  <Icon name={item.icon} size={15} fill={item.color} />
                ) : (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill={item.color} aria-hidden="true">
                    <path d={TAILWIND_PATH} />
                  </svg>
                )}
                {item.label}
              </li>
            ))}
          </ul>
          <span className="text-[12.5px] text-[#8A999D]">{t('hosted')}</span>
        </div>
        <div className="yv-fcol yv-fright flex flex-col items-end gap-3.5">
          <span className="text-[13px] text-[#8A999D]">{t('follow')}</span>
          <div className="flex gap-2">
            <a href={profile.linkedin.href} target="_blank" rel="noopener" className="yv-fsoc" aria-label={`LinkedIn ${tc('newTab')}`} title="LinkedIn">
              <Icon name="in" size={17} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" />
            </a>
            <a href={profile.github.href} target="_blank" rel="noopener" className="yv-fsoc" aria-label={`GitHub ${tc('newTab')}`} title="GitHub">
              <Icon name="github" size={17} fill="currentColor" />
            </a>
            {profile.scholar !== null ? (
              <a
                href={known(profile.scholar) ?? '#'}
                target="_blank"
                rel="noopener"
                className="yv-fsoc"
                aria-label={`Google Scholar ${tc('newTab')}`}
                title={known(profile.scholar) ? 'Google Scholar' : profile.scholar}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d={SCHOLAR_PATH} />
                </svg>
              </a>
            ) : null}
            <a href={`mailto:${email}`} className="yv-fsoc" aria-label={email} title={email}>
              <Icon name="mail" size={17} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
            </a>
          </div>
          {profile.cv !== null ? (
            <a href={known(profile.cv) ?? '#'} {...eventAttributes('cv_download', { location: 'footer' })} className="text-[14px] font-medium text-lime">
              {known(profile.cv) ? t('cv') : profile.cv}
            </a>
          ) : null}
        </div>
      </div>
      <div className="mx-auto max-w-300 px-6">
        <div className="yv-fbot flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-[#1E2C32] pt-4.5 pb-7 text-[13px] text-[#8A999D]">
          <span>
            © {year} {profile.shortName} · YVALTT
          </span>
          <span>{t('rights')}</span>
        </div>
      </div>
    </footer>
  );
}
