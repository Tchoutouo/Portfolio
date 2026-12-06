import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { AssistantWidget } from '@/components/assistant/AssistantWidget';
import { BackToTop } from '@/components/layout/BackToTop';
import { Footer } from '@/components/layout/Footer';
import { ThemeScript } from '@/components/layout/ThemeScript';
import { IconColorStyles } from '@/components/ui/IconColors';
import { content } from '@content/index';
import { routing } from '@/i18n/routing';
import { fontVariables } from '../fonts';
import '../globals.css';

export const dynamicParams = false;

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
        <NextIntlClientProvider>
          {children}
          <Footer />
          <BackToTop />
          <AssistantWidget />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
