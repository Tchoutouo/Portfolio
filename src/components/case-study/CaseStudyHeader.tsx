import { getTranslations } from 'next-intl/server';
import { ProjectCover } from '@/components/projects/ProjectCover';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/i18n/navigation';
import type { ProjectCover as Cover } from '@/lib/content/schemas';

type HeaderProps = {
  title: string;
  kind: string | null;
  team: boolean;
  ribbon?: string | null;
  /** Chapeau : l'accroche de l'étude, ou le résumé du projet pour une page légère. */
  lede: string | null;
};

/** En-tête d'une page de projet (CaseStudy.dc.html) : fil d'Ariane, étiquettes, titre, chapeau. */
export async function CaseStudyHeader({ title, kind, team, ribbon, lede }: HeaderProps) {
  const t = await getTranslations();
  return (
    <section className="mx-auto flex max-w-300 flex-col gap-5.5 px-6 pt-12 pb-9">
      <nav aria-label={t('common.crumb')} className="flex flex-wrap gap-2 text-[14px] text-muted">
        <Link href="/projets" className="yv-ul">
          {t('common.nav.projects')}
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page" className="text-fg">
          {title}
        </span>
      </nav>
      {kind || team || ribbon ? (
        <div className="flex flex-wrap gap-2">
          {kind ? <span className="cs-chip text-accent">{kind}</span> : null}
          {team ? (
            <span className="cs-chip">
              <Icon name="user" size={14} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
              {t('caseStudy.team')}
            </span>
          ) : null}
          {ribbon ? (
            <span className="cs-chip" style={{ background: '#C6F15B', color: '#101B20', borderColor: '#C6F15B' }}>
              {ribbon}
            </span>
          ) : null}
        </div>
      ) : null}
      <h1 className="m-0 font-display text-[clamp(44px,6vw,84px)] leading-none font-semibold tracking-[-0.035em]">{title}</h1>
      {lede ? <p className="m-0 max-w-[34em] text-[clamp(19px,1.8vw,22px)] leading-[1.5] text-muted">{lede}</p> : null}
    </section>
  );
}

type CoverProps = { cover: Cover; accent: string; placeholders: boolean };

/** Bandeau 21:9 (4:3 sur téléphone) : la capture quand elle existe, sinon le grand motif en graphe. */
export async function CaseStudyCover({ cover, accent, placeholders }: CoverProps) {
  const tp = await getTranslations('placeholders');
  return (
    <section className="mx-auto max-w-300 px-6 pb-16">
      <div className="cs-cover">
        {cover.type === 'image' ? (
          <ProjectCover cover={cover} accent={accent} sizes="(max-width: 1199px) calc(100vw - 48px), 1152px" preload />
        ) : (
          <>
            <CaseMotif accent={accent} />
            {placeholders ? (
              <span className="absolute bottom-4 left-5 text-[14px] text-[#B5C2C4]" aria-hidden="true">
                {tp('shot')}
              </span>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}

/** Grand motif des études de cas sans capture (1150 × 490), à la couleur du projet. */
function CaseMotif({ accent }: { accent: string }) {
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1150 490" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g stroke="#B5C2C4" strokeWidth="1.2" opacity="0.35">
        <line x1="220" y1="150" x2="440" y2="250" />
        <line x1="440" y1="250" x2="640" y2="130" />
        <line x1="440" y1="250" x2="560" y2="390" />
        <line x1="640" y1="130" x2="800" y2="290" />
        <line x1="560" y1="390" x2="800" y2="290" />
        <line x1="220" y1="150" x2="260" y2="370" />
        <line x1="260" y1="370" x2="440" y2="250" />
        <line x1="800" y1="290" x2="930" y2="170" />
      </g>
      <g stroke={accent} strokeWidth="2.5">
        <line x1="440" y1="250" x2="640" y2="130" />
        <line x1="440" y1="250" x2="560" y2="390" />
      </g>
      <circle cx="220" cy="150" r="10" fill="#00C9D8" />
      <circle cx="440" cy="250" r="26" fill={accent} />
      <circle cx="640" cy="130" r="14" fill="#F47721" />
      <circle cx="560" cy="390" r="12" fill="#00C9D8" />
      <circle cx="800" cy="290" r="15" fill="#835CFF" />
      <circle cx="260" cy="370" r="9" fill="#00C9D8" />
      <circle cx="930" cy="170" r="10" fill="#00C9D8" />
    </svg>
  );
}
