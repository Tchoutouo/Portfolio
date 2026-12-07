import type { getPublications } from '@/lib/content/resolve';

type Theme = ReturnType<typeof getPublications>['themes'][number];

/** Les trois thèmes de recherche, sous l'introduction (Publications.dc.html). */
export function Themes({ themes }: { themes: Theme[] }) {
  return (
    <section className="mx-auto max-w-300 px-6 pb-12">
      <ul role="list" className="pub-themes m-0 list-none p-0">
        {themes.map((theme) => (
          <li key={theme.title} className="pg-card flex flex-col gap-2.5 p-5.5">
            <span aria-hidden="true" className="h-1 w-8.5 rounded-[4px]" style={{ background: theme.color }} />
            <span className="font-display text-[19px] font-semibold">{theme.title}</span>
            <span className="text-[15px] leading-[1.55] text-muted">{theme.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
