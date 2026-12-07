'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { eventAttributes } from '@/lib/analytics';
import type { Href, NavItem } from '@/lib/nav';

const ARROW = 'M5 12h14M13 6l6 6-6 6';

/** Largeur à partir de laquelle le menu principal s'affiche en entier (layout.css). */
const WIDE = '(min-width: 1024px)';

/**
 * Menu replié sous 1024 px : le bouton reste dans l'en-tête, le panneau s'ouvre sous la barre
 * (positionné par rapport à .yv-navwrap). Échap le ferme et rend le focus au bouton. Une fenêtre
 * qui dépasse 1024 px (tablette tournée, fenêtre agrandie) le ferme aussi : le bouton disparaît.
 */
export function MobileMenu({ items, contactHref }: { items: NavItem[]; contactHref: Href }) {
  const t = useTranslations('common');
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia(WIDE);
    const onChange = () => {
      if (wide.matches) setOpen(false);
    };
    wide.addEventListener('change', onChange);
    return () => wide.removeEventListener('change', onChange);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        // Seulement menu ouvert : fermé, le panneau n'existe pas dans la page.
        aria-controls={open ? 'yv-menu' : undefined}
        onClick={() => setOpen((value) => !value)}
        className="yv-menu-btn yv-show-sm yv-btn h-10.5 cursor-pointer items-center rounded-full border border-fg bg-transparent px-4 font-sans text-[15px] font-medium text-fg"
      >
        {open ? t('close') : t('menu')}
      </button>
      {open ? (
        <nav
          id="yv-menu"
          aria-label={t('menu')}
          className="absolute top-full right-0 left-0 z-24 box-border flex max-h-[calc(100vh-67px)] flex-col overflow-y-auto border-b border-hair bg-bg px-4 pt-1 pb-5"
        >
          {items.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              aria-current={item.current ? 'page' : undefined}
              onClick={close}
              className="flex items-center justify-between border-b border-hair py-3.5 font-display text-[28px] font-semibold text-fg no-underline"
            >
              {t(`nav.${item.key}`)}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={ARROW} />
              </svg>
            </Link>
          ))}
          <Link
            href={contactHref}
            {...eventAttributes('contact_cta_click', { location: 'menu' })}
            onClick={close}
            className="yv-btn yv-primary mt-4.5 flex h-13 items-center justify-center rounded-full bg-lime text-[16px] font-semibold text-ink no-underline [--focus:#C6F15B]"
          >
            {t('ctaNav')}
          </Link>
        </nav>
      ) : null}
    </>
  );
}
