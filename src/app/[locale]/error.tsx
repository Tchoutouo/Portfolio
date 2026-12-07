'use client';

import { useTranslations } from 'next-intl';
import { Header } from '@/components/layout/Header';
import { primaryAction, secondaryAction, StatusPanel } from '@/components/layout/StatusPanel';
import { Link } from '@/i18n/navigation';
import { pageTitle } from '@/lib/title';
import { Main } from '@/components/layout/Main';

/** Erreur imprévue dans une page : message dans le cadre du site ; « Réessayer » relance son rendu. */
export default function ErrorPage({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = useTranslations('errorPage');
  return (
    <>
      <title>{pageTitle(t('title'))}</title>
      <Header page="other" />
      <Main>
        <StatusPanel
          eyebrow={t('eyebrow')}
          title={t('title')}
          text={t('text')}
          actions={
            <>
              <button type="button" onClick={() => retry()} className={primaryAction}>
                {t('retry')}
              </button>
              <Link href="/" className={secondaryAction}>
                {t('home')}
              </Link>
            </>
          }
        />
      </Main>
    </>
  );
}
