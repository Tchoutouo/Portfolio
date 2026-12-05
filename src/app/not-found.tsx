import Link from 'next/link';
import { primaryAction, secondaryAction } from '@/components/layout/StatusPanel';
import { ThemeScript } from '@/components/layout/ThemeScript';
import { pageTitle } from '@/lib/title';
import en from '../../messages/en.json';
import fr from '../../messages/fr.json';
import { fontVariables } from './fonts';
import './globals.css';

/**
 * 404 des adresses que le proxy next-intl ne traite pas (/api/…, fichiers) : aucune langue n'est
 * connue, la page est donc bilingue, sans l'en-tête du site.
 */
export default function RootNotFound() {
  return (
    <html lang="fr" data-theme="dark" className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Titre en élément : servie en gabarit vide, cette page n'a pas ses métadonnées. */}
        <title>{pageTitle(fr.notFound.title)}</title>
        <ThemeScript />
      </head>
      <body className="yv-root">
        <main className="mx-auto flex min-h-svh max-w-300 flex-col justify-center gap-5.5 px-6 py-16">
          <span className="text-[13px] font-semibold tracking-[0.1em] text-accent uppercase">{fr.notFound.eyebrow}</span>
          <h1 className="m-0 font-display text-[clamp(44px,6vw,80px)] leading-none font-semibold tracking-[-0.035em]">{fr.notFound.title}</h1>
          <p lang="en" className="m-0 font-display text-[clamp(22px,2.4vw,30px)] font-semibold text-muted">
            {en.notFound.title}
          </p>
          <p className="m-0 max-w-[34em] text-[18px] leading-[1.55] text-muted">{fr.notFound.text}</p>
          <p lang="en" className="m-0 max-w-[34em] text-[18px] leading-[1.55] text-muted">
            {en.notFound.text}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-3">
            <Link href="/fr" className={primaryAction}>
              {fr.notFound.langHome}
            </Link>
            <Link href="/en" lang="en" hrefLang="en" className={secondaryAction}>
              {en.notFound.langHome}
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
