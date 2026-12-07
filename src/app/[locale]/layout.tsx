import { notFound } from 'next/navigation';
import Script from 'next/script';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { AssistantWidget } from '@/components/assistant/AssistantWidget';
import { BackToTop } from '@/components/layout/BackToTop';
import { Footer } from '@/components/layout/Footer';
import { SkipLink } from '@/components/layout/SkipLink';
import { ThemeScript } from '@/components/layout/ThemeScript';
import { IconColorStyles } from '@/components/ui/IconColors';
import { umamiScript } from '@/lib/analytics';
import { SITE_URL } from '@/lib/site';
import { content } from '@content/index';
import { routing } from '@/i18n/routing';
import { fontVariables } from '../fonts';
import '../globals.css';

export const dynamicParams = false;

/** Mesure d'audience : le script d'Umami, seulement si l'identifiant du site est défini (spec § 5.8). */
const umami = umamiScript({
  websiteId: process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID,
  src: process.env.NEXT_PUBLIC_UMAMI_SRC,
  siteUrl: SITE_URL,
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html
      lang={locale}
      data-theme="dark"
      className={fontVariables}
      suppressHydrationWarning
    >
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
