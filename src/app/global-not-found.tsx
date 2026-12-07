import { headers } from 'next/headers';
import { hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { LocaleNotFound } from '@/components/layout/LocaleNotFound';
import { SiteDocument } from '@/components/layout/SiteDocument';
import { routing } from '@/i18n/routing';
import BilingualNotFound from './not-found';
import './globals.css';

/** En-tête de requête où le proxy next-intl (src/proxy.ts) dépose la langue de l'adresse. */
const LOCALE_HEADER = 'x-next-intl-locale';

/**
 * 404 des adresses sans route (slugs inconnus compris : dynamicParams = false), rendue au serveur à
 * chaque requête avec le statut 404 : la 404 de la langue de l'adresse, dans son document (en-tête,
 * pied de page). Hors des langues (/api/…, fichiers, que le proxy ne traite pas), la 404 bilingue.
 * Un fichier à part, et non app/not-found.tsx : celui-ci part avec chaque page, et lire l'en-tête
 * de la requête y rendrait toutes les pages dynamiques.
 */
export default async function GlobalNotFound() {
  const locale = (await headers()).get(LOCALE_HEADER);
  if (!hasLocale(routing.locales, locale)) return <BilingualNotFound />;
  setRequestLocale(locale);
  return (
    <SiteDocument locale={locale}>
      <LocaleNotFound />
    </SiteDocument>
  );
}
