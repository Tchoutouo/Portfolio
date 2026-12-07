import { Link } from '@/i18n/navigation';
import { eventAttributes } from '@/lib/analytics';

type Props = {
  /** « Étude de cas suivante » ou, pour une page légère, « Projet suivant ». */
  label: string;
  slug: string;
  title: string;
};

/** Bandeau de fin de page : le projet suivant, en grand (CaseStudy.dc.html). */
export function NextProject({ label, slug, title }: Props) {
  return (
    <section className="border-t border-hair">
      <Link
        href={{ pathname: '/projets/[slug]', params: { slug } }}
        {...eventAttributes('case_study_open', { slug, location: 'next' })}
        className="cs-next mx-auto flex max-w-300 flex-wrap items-center justify-between gap-6 px-6 py-12 text-fg no-underline"
      >
        <span className="flex flex-col gap-1.5">
          <span className="text-[15px] text-muted">{label}</span>
          <span className="cs-next-t pb-1 font-display text-[clamp(32px,4vw,44px)] font-semibold tracking-[-0.025em]">{title}</span>
        </span>
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-lime text-ink" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </Link>
    </section>
  );
}
