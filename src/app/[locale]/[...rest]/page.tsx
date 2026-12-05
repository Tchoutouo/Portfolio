import { notFound } from 'next/navigation';

/** Toute autre adresse d'une langue : la page 404 du site, dans cette langue (next-intl). */
export default function UnknownPage() {
  notFound();
}
