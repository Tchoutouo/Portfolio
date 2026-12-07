'use client';

import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Link, usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { eventAttributes } from '@/lib/analytics';
import { languageHref, type Href } from '@/lib/nav';

/**
 * Liens vers la même page dans chaque langue (slug et ancre compris). L'ancre courante est
 * relue au survol, au focus et à l'appui : une navigation par ancre ne déclenche pas toujours
 * `hashchange`, et le rendu serveur n'en connaît aucune.
 */
export function LanguageSwitch() {
  const t = useTranslations('common');
  const active = useLocale();
  const from = routing.locales.find((code) => code === active) ?? routing.defaultLocale;
  const pathname = usePathname();
  const target = languageHref(pathname, useParams());
  const [hash, setHash] = useState('');
  const refresh = () => setHash(window.location.hash.slice(1));

  return (
    <div role="group" aria-label={t('langLabel')} className="inline-flex rounded-full border border-border p-[3px]">
      {routing.locales.map((locale) => {
        const on = locale === active;
        const href = (hash ? { ...(target as object), hash } : target) as Href;
        return (
          <Link
            key={locale}
            href={href}
            locale={locale}
            lang={locale}
            hrefLang={locale}
            // Le nom contient le texte visible (WCAG 2.5.3) : « FR, Français ».
            aria-label={`${locale.toUpperCase()}, ${t(`langName.${locale}`)}`}
            title={t(`langName.${locale}`)}
            aria-current={on ? 'true' : undefined}
            // Cliquer la langue active n'en change pas : pas d'événement.
            {...(on ? {} : eventAttributes('lang_switch', { from, to: locale }))}
            onPointerEnter={refresh}
            onPointerDown={refresh}
            onFocus={refresh}
            className={`yv-lang box-border inline-flex h-8.5 min-w-10.5 items-center justify-center rounded-full px-2.5 font-sans text-[12px] font-bold tracking-[0.08em] no-underline ${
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
