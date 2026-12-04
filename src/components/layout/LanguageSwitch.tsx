'use client';

import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Link, usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import type { Href } from '@/lib/nav';

/**
 * Liens vers la même page dans chaque langue (slug et ancre compris). L'ancre courante est
 * relue au survol, au focus et à l'appui : une navigation par ancre ne déclenche pas toujours
 * `hashchange`, et le rendu serveur n'en connaît aucune.
 */
export function LanguageSwitch() {
  const t = useTranslations('common');
  const active = useLocale();
  const pathname = usePathname();
  // Paramètres de la route (slug…), sans la langue que `locale` remplace.
  const params = Object.fromEntries(Object.entries(useParams()).filter(([key]) => key !== 'locale'));
  const [hash, setHash] = useState('');
  const refresh = () => setHash(window.location.hash.slice(1));

  return (
    <div role="group" aria-label={t('langLabel')} className="inline-flex rounded-full border border-border p-[3px]">
      {routing.locales.map((locale) => {
        const on = locale === active;
        const href = { pathname, params, ...(hash ? { hash } : {}) } as unknown as Href;
        return (
          <Link
            key={locale}
            href={href}
            locale={locale}
            lang={locale}
            hrefLang={locale}
            aria-label={t(`langName.${locale}`)}
            title={t(`langName.${locale}`)}
            aria-current={on ? 'true' : undefined}
            onPointerEnter={refresh}
            onPointerDown={refresh}
            onFocus={refresh}
            className={`yv-lang inline-flex h-8.5 min-w-10.5 items-center justify-center rounded-full px-2.5 font-sans text-[12px] font-bold tracking-[0.08em] no-underline ${
              on ? 'bg-lime text-ink' : 'bg-transparent text-muted'
            }`}
          >
            {locale.toUpperCase()}
          </Link>
        );
      })}
    </div>
  );
}
