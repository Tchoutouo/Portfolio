import { useTranslations } from 'next-intl';
import { LogoY } from '@/components/ui/LogoY';
import { Link } from '@/i18n/navigation';
import { eventAttributes } from '@/lib/analytics';
import { getContactHref, getNavItems, type PageId } from '@/lib/nav';
import { LanguageSwitch } from './LanguageSwitch';
import { MobileMenu } from './MobileMenu';
import { NavLinks } from './NavLinks';
import { ThemeToggle } from './ThemeToggle';

/**
 * En-tête collant (Home.dc.html, header) : composant serveur, avec trois îlots clients
 * (langue, thème, menu mobile). `page` décide de l'entrée active et de la cible du contact.
 */
export function Header({ page }: { page: PageId }) {
  const t = useTranslations('common');
  const items = getNavItems(page);
  const contact = getContactHref(page);

  return (
    <div className="yv-navwrap sticky top-0 z-25 border-b border-hair bg-[var(--navBg)] backdrop-blur-[10px]">
      <header className="yv-hdr mx-auto flex max-w-300 items-center gap-4 px-6 py-3">
        <Link href="/" aria-label={`YVALTT, ${t('home')}`} className="flex flex-none items-center gap-2.5 no-underline">
          <LogoY size={32} />
          <span className="yv-brand-word font-display text-[20px] font-bold tracking-[0.01em]">YVALTT</span>
        </Link>
        <NavLinks items={items} />
        <div className="yv-navgap ml-auto flex flex-none items-center gap-2">
          <LanguageSwitch />
          <ThemeToggle />
          <Link
            href={contact}
            {...eventAttributes('contact_cta_click', { location: 'header' })}
            className="yv-btn yv-primary yv-hide-md inline-flex h-10.5 items-center gap-2 rounded-full bg-lime px-4.5 text-[14px] font-semibold text-ink no-underline [--focus:#C6F15B]"
          >
            {t('ctaNav')}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
          <MobileMenu items={items} contactHref={contact} />
        </div>
      </header>
    </div>
  );
}
