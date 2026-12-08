import Script from 'next/script';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { fontVariables } from '@/app/fonts';
import { AssistantWidget } from '@/components/assistant/AssistantWidget';
import { BackToTop } from '@/components/layout/BackToTop';
import { Footer } from '@/components/layout/Footer';
import { SkipLink } from '@/components/layout/SkipLink';
import { ThemeScript } from '@/components/layout/ThemeScript';
import { IconColorStyles } from '@/components/ui/IconColors';
import type { Locale } from '@/i18n/routing';
import { umamiScript } from '@/lib/analytics';
import { SITE_URL } from '@/lib/site';
import { content } from '@content/index';

/** Mesure d'audience : le script d'Umami, seulement si l'identifiant du site est défini (spec § 5.8). */
const umami = umamiScript({
  websiteId: process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID,
  src: process.env.NEXT_PUBLIC_UMAMI_SRC,
  siteUrl: SITE_URL,
});

/**
 * Document d'une langue, de <html> à </body> : la mise en page de app/[locale], et la 404 de cette
 * langue que rend app/global-not-found.tsx. L'appelant fixe la langue (setRequestLocale) et
 * charge globals.css.
 */
export function SiteDocument({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <html lang={locale} data-theme="dark" className={fontVariables} suppressHydrationWarning>
      {/* eslint-disable-next-line @next/next/no-head-element -- document du routeur app, rendu par une mise en page */}
      <head>
        <ThemeScript />
        <IconColorStyles colors={content.iconColors} />
      </head>
      <body className="yv-root">
        <SkipLink />
        <NextIntlClientProvider>
          {children}
          <Footer />
          <BackToTop />
          <AssistantWidget />
        </NextIntlClientProvider>
        {umami ? (
          <Script src={umami.src} data-website-id={umami.websiteId} data-domains={umami.domains} strategy="afterInteractive" />
        ) : null}
      </body>
    </html>
  );
}
