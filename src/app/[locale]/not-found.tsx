import { LocaleNotFound } from '@/components/layout/LocaleNotFound';

/**
 * 404 levée par notFound() pendant le rendu d'une page de la langue. Next n'en rend au serveur
 * qu'une coquille d'erreur, que le navigateur complète avec cette page : les adresses inconnues
 * passent donc par app/global-not-found.tsx, rendue au serveur (aucune route attrape-tout, slugs
 * fermés).
 */
export default function NotFound() {
  return <LocaleNotFound />;
}
