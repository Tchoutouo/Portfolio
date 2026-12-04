import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { NavItem } from '@/lib/nav';

/** Menu principal en pilule (grand écran) ; masqué sous 1024 px au profit du menu mobile. */
export function NavLinks({ items }: { items: NavItem[] }) {
  const t = useTranslations('common');
  return (
    <nav aria-label={t('navLabel')} className="yv-nav-links mx-auto flex items-center gap-0.5 rounded-full border border-hair bg-[var(--navPill)] p-1">
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          aria-current={item.current ? 'page' : undefined}
          className={`yv-navlink inline-flex h-9 items-center gap-[7px] rounded-full px-4 text-[14px] font-medium whitespace-nowrap no-underline ${
            item.current ? 'bg-[var(--navActive)] text-fg' : 'bg-transparent text-muted'
          }`}
        >
          {t(`nav.${item.key}`)}
        </Link>
      ))}
    </nav>
  );
}
