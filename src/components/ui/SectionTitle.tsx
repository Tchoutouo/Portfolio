type SectionTitleProps = {
  /** Identifiant du titre, pour l'aria-labelledby de la section. */
  id?: string;
  title: string;
  intro?: string;
  /** h1 pour le titre d'une page (Projets, À propos…), h2 pour une section. */
  as?: 'h1' | 'h2';
};

const headingClass = {
  h1: 'text-[clamp(40px,5vw,64px)] leading-[1.05] tracking-[-0.03em]',
  h2: 'text-[clamp(30px,3.2vw,40px)] leading-[1.1] tracking-[-0.02em]',
};

/**
 * Motif des titres des maquettes (.yv-ht) : le titre entre deux lignes qui s'effacent vers
 * l'extérieur, puis l'introduction. Le parent fournit la colonne centrée.
 */
export function SectionTitle({ id, title, intro, as: Heading = 'h2' }: SectionTitleProps) {
  return (
    <>
      <div className="yv-ht">
        <span className="yv-hl bg-[linear-gradient(90deg,transparent,var(--line))]" aria-hidden="true" />
        <Heading
          id={id}
          className={`m-0 flex-[0_1_auto] text-center font-display font-semibold ${headingClass[Heading]}`}
        >
          {title}
        </Heading>
        <span className="yv-hl bg-[linear-gradient(90deg,var(--line),transparent)]" aria-hidden="true" />
      </div>
      {intro ? (
        <p className={`m-0 text-[17px] leading-[1.6] text-muted ${Heading === 'h1' ? 'max-w-[42em]' : 'max-w-[40em]'}`}>
          {intro}
        </p>
      ) : null}
    </>
  );
}
