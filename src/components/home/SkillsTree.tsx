import { getLocale, getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { iconFill } from '@/components/projects/StackLogo';
import { Icon } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Reveal';
import { SectionTitle } from '@/components/ui/SectionTitle';
import type { Locale } from '@/i18n/routing';
import { getHome, getProjects } from '@/lib/content/resolve';

type Category = ReturnType<typeof getHome>['skillCategories'][number];
type Skill = Category['items'][number];

/** « Utilisé dans KG-Builder, GOO AI », ou null si aucun projet du portfolio n'emploie la compétence. */
type Usage = (skill: Skill) => string | null;

function SkillItem({ skill, index, usage, lowerFirst }: { skill: Skill; index: number; usage: Usage; lowerFirst: (text: string) => string }) {
  const used = usage(skill);
  const ring = used ? '2px var(--used)' : '1px var(--coinRing)';
  return (
    <li className="yv-skill relative flex w-24 flex-col items-center gap-2.5" style={{ '--d': `${index * 55}ms` } as CSSProperties}>
      <span
        className="yv-coin flex h-16 w-16 items-center justify-center rounded-full bg-coin"
        style={{ boxShadow: `inset 0 0 0 ${ring}, var(--coinShadow)` }}
        aria-hidden="true"
      >
        {skill.icon ? (
          <Icon name={skill.icon} size={30} fill={iconFill(skill.icon)} />
        ) : (
          <span className="font-display text-[15px] font-bold tracking-[-0.01em]">{skill.monogram}</span>
        )}
      </span>
      <span className="text-center text-[14px] leading-[1.25]">
        {skill.name}
        {used ? <span className="yv-sr">, {lowerFirst(used)}</span> : null}
      </span>
      {used ? (
        <span className="yv-tip bg-[var(--tipBg)] text-[var(--tipFg)]" aria-hidden="true">
          {used}
        </span>
      ) : null}
    </li>
  );
}

function CategoryCard(props: { category: Category; usage: Usage; lowerFirst: (text: string) => string }) {
  const { category } = props;
  return (
    <div className="yv-cat box-border flex max-w-full flex-col items-center gap-4.5 rounded-[20px] border border-hair bg-[image:var(--card)] px-6 pt-5 pb-6.5 shadow-[var(--lift)]">
      <h3 className="m-0 font-display text-[17px] font-semibold tracking-[0.01em] text-accent">{category.title}</h3>
      <ul role="list" className="yv-skills m-0 flex list-none flex-wrap justify-center gap-x-2.5 gap-y-4.5 p-0">
        {category.items.map((skill, index) => (
          <SkillItem key={skill.name} skill={skill} index={index} usage={props.usage} lowerFirst={props.lowerFirst} />
        ))}
      </ul>
    </div>
  );
}

/**
 * Section #competences : une catégorie racine (les langages), puis deux branches. L'anneau
 * orange marque une compétence employée dans un projet du portfolio, nommé au survol.
 */
export async function SkillsTree() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('home');
  const { skillCategories, skillBranches } = getHome(locale);
  const titles = new Map(getProjects(locale).map((project) => [project.slug, project.title]));
  const byId = new Map(skillCategories.map((category) => [category.id, category]));

  const usage: Usage = (skill) => {
    const names = (skill.usedIn ?? []).flatMap((slug) => titles.get(slug) ?? []);
    return names.length > 0 ? `${t('usedIn')} ${names.join(', ')}` : null;
  };
  const lowerFirst = (text: string) => text.charAt(0).toLocaleLowerCase(locale) + text.slice(1);
  const [root] = skillCategories;
  const branches = skillBranches.map((branch) => ({
    label: branch.label,
    categories: branch.categories.flatMap((id) => byId.get(id) ?? []),
  }));

  return (
    <section id="competences" aria-labelledby="competences-titre" className="yv-sec mx-auto flex max-w-300 flex-col gap-10 px-6 pt-10 pb-24">
      <div className="flex flex-col items-center gap-4.5 text-center">
        <SectionTitle id="competences-titre" title={t('skillsTitle')} intro={t('skillsIntro')} />
        <span className="inline-flex items-center gap-2.5 text-[14px] text-muted">
          <span className="h-4.5 w-4.5 flex-[0_0_18px] rounded-full bg-coin shadow-[inset_0_0_0_2px_var(--accent)]" aria-hidden="true" />
          {t('skillsLegend')}
        </span>
      </div>
      <div className="flex flex-col items-center">
        {root ? (
          <Reveal className="yv-cw flex max-w-full flex-col items-center">
            <CategoryCard category={root} usage={usage} lowerFirst={lowerFirst} />
            <span className="yv-conn h-10 w-px bg-line" aria-hidden="true" />
          </Reveal>
        ) : null}
        <div className="yv-branches relative grid w-full grid-cols-[repeat(2,minmax(0,1fr))] items-start gap-x-7 gap-y-0">
          <span className="yv-rail absolute top-0 right-[25%] left-[25%] h-px bg-line" aria-hidden="true" />
          {branches.map((branch) => (
            <div key={branch.label} className="flex min-w-0 flex-col items-center">
              <span className="yv-conn h-6 w-px bg-line" aria-hidden="true" />
              <span className="inline-flex h-8 items-center rounded-full border border-line bg-bg px-3.5 text-[12px] font-semibold tracking-[0.08em] text-muted uppercase">
                {branch.label}
              </span>
              {branch.categories.map((category) => (
                <Reveal key={category.id} className="yv-cw flex max-w-full flex-col items-center">
                  <span className="yv-conn h-8 w-px bg-line" aria-hidden="true" />
                  <CategoryCard category={category} usage={usage} lowerFirst={lowerFirst} />
                </Reveal>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
