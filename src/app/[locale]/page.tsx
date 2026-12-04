import { setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/layout/Header';

// Page provisoire : remplacée par l'accueil à la tâche 7.
export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <Header page="home" />
      <main className="mx-auto max-w-[1200px] px-6 py-12">
        <h1 className="m-0 font-display text-[40px] font-semibold">YVALTT</h1>
      </main>
    </>
  );
}
