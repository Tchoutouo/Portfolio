'use client';

import { useTranslations } from 'next-intl';
import { useCopy } from '@/components/ui/useCopy';

type Props = {
  /** Cible de l'aria-controls du bouton « Citer ». */
  id: string;
  bibtex: string;
  open: boolean;
};

/**
 * Référence BibTeX d'un article et bouton de copie ; la copie est annoncée (role="status").
 * Toujours présente dans le DOM, masquée quand elle est fermée, pour que l'aria-controls du
 * bouton « Citer » désigne un élément existant.
 */
export function CiteBox({ id, bibtex, open }: Props) {
  const t = useTranslations('research');
  const { copied, copy } = useCopy();
  const done = copied === bibtex;
  return (
    <div id={id} hidden={!open}>
      <div className="mt-1 flex flex-col gap-2">
        <pre className="pg-bib">{bibtex}</pre>
        <div className="flex items-center gap-2.5">
          <button type="button" className="pg-btn" onClick={() => copy(bibtex)}>
            {done ? t('pubCopied') : t('pubCopy')}
          </button>
          <span role="status" className="text-[13px] text-muted">
            {done ? t('pubCopiedSt') : ''}
          </span>
        </div>
      </div>
    </div>
  );
}
