import { getTranslations } from 'next-intl/server';

/** Les trois sections de la page, dans l'ordre (Contact.dc.html : jumps). */
const JUMPS = [
  { key: 'career', n: '01', href: '#parcours', color: 'var(--research)', delay: 200 },
  { key: 'education', n: '02', href: '#formations', color: 'var(--accent)', delay: 280 },
  { key: 'contact', n: '03', href: '#contact', color: 'var(--link)', delay: 360 },
] as const;

/** « Sur cette page » : liens vers le parcours, les formations et le contact. */
export async function OnThisPage() {
  const t = await getTranslations('about');
  return (
    <nav aria-label={t('aOnPage')} className="flex min-w-0 flex-[1_1_340px] flex-col gap-3">
      {JUMPS.map((jump) => (
        <a
          key={jump.key}
          href={jump.href}
          className="yv-jump yv-up grid grid-cols-[52px_minmax(0,1fr)_20px] items-center gap-4 rounded-2xl border border-hair bg-[image:var(--card)] px-5 py-4.5 text-fg no-underline"
          style={{ animationDelay: `${jump.delay}ms` }}
        >
          {/* Le numéro ne sert qu'à l'œil : le nom du lien commence par le titre de la section. */}
          <span aria-hidden="true" className="font-display text-[26px] font-bold" style={{ color: jump.color }}>
            {jump.n}
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="font-display text-[19px] font-semibold">{t(`jumps.${jump.key}.title`)}</span>
            <span className="text-[14px] text-muted">{t(`jumps.${jump.key}.text`)}</span>
          </span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 5v14M6 13l6 6 6-6" />
          </svg>
        </a>
      ))}
    </nav>
  );
}
