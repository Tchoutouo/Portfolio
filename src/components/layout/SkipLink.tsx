import { getTranslations } from 'next-intl/server';

/**
 * Lien d'évitement « Aller au contenu » : premier arrêt de la touche Tab, il saute l'en-tête et
 * mène au contenu principal (Main). Invisible tant qu'il n'a pas le focus (layout.css, .yv-skip).
 */
export async function SkipLink() {
  const t = await getTranslations('common');
  return (
    <a href="#main-content" className="yv-skip">
      {t('skipToContent')}
    </a>
  );
}
