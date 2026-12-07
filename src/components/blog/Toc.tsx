import { getTranslations } from 'next-intl/server';
import type { TocEntry } from '@/lib/blog';

/** Sommaire de l'article (Article.dc.html) : un lien par titre de niveau 2, collant sur grand écran. */
export async function Toc({ entries }: { entries: TocEntry[] }) {
  const t = await getTranslations('article');
  return (
    <nav aria-labelledby="sommaire-titre" className="art-toc">
      <span id="sommaire-titre" className="text-[12px] font-semibold tracking-[0.1em] text-muted uppercase">
        {t('artToc')}
      </span>
      <ol role="list" className="m-0 flex list-none flex-col gap-2.5 p-0">
        {entries.map(({ id, label }) => (
          // En flex, le lien compte ses 2 px de soulignement dans la hauteur de l'entrée (maquette).
          <li key={id} className="flex">
            <a href={`#${id}`} className="yv-ul text-muted">
              {label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
