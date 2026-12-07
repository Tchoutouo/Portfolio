import { getTranslations } from 'next-intl/server';
import { Header } from '@/components/layout/Header';
import { primaryAction, secondaryAction, StatusPanel } from '@/components/layout/StatusPanel';
import { Link } from '@/i18n/navigation';
import { pageTitle } from '@/lib/title';
import { Main } from '@/components/layout/Main';

/**
 * Contenu de la 404 d'une langue (titre, en-tête, message, liens), dans le document de la langue :
 * app/not-found.tsx pour une adresse inconnue, app/[locale]/not-found.tsx sinon.
 */
export async function LocaleNotFound() {
  const t = await getTranslations();
  return (
    <>
      {/* Un not-found imbriqué n'exporte pas de métadonnées : React place ce titre dans <head>. */}
      <title>{pageTitle(t('notFound.title'))}</title>
      <Header page="other" />
      <Main>
        <StatusPanel
          eyebrow={t('notFound.eyebrow')}
          title={t('notFound.title')}
          text={t('notFound.text')}
          actions={
            <>
              <Link href="/" className={primaryAction}>
                {t('notFound.home')}
              </Link>
              <Link href="/projets" className={secondaryAction}>
                {t('notFound.projects')}
              </Link>
            </>
          }
          more={
            <p className="m-0 flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] text-muted">
              {t('notFound.more')}
              <Link href="/recherche" className="yv-ul">
                {t('common.nav.research')}
              </Link>
              <Link href="/blog" className="yv-ul">
                {t('common.nav.blog')}
              </Link>
              <Link href="/a-propos" className="yv-ul">
                {t('common.nav.about')}
              </Link>
            </p>
          }
        />
      </Main>
    </>
  );
}
