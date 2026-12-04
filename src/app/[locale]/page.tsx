import { setRequestLocale } from 'next-intl/server';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

// Page provisoire : remplacée par l'accueil à la tâche 7.
export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <main className="mx-auto max-w-[1200px] px-6 py-12">
      <h1 className="font-display m-0 text-[40px] font-semibold">YVALTT</h1>
      <ThemeToggle />
    </main>
  );
}
