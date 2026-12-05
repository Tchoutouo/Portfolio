import type { MDXComponents } from 'mdx/types';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

type Labels = {
  /** Titre de l'encadré « À retenir » (article.artNoteT). */
  takeaway: string;
};

/**
 * Composants des articles MDX (Article.dc.html). Le texte prend le style de .art-body (blog.css) ;
 * seuls changent le bloc de code et l'encadré, écrit `<Takeaway>…</Takeaway>` dans un article.
 */
export function articleComponents(labels: Labels): MDXComponents {
  return {
    // Un bloc de code peut défiler : il prend le focus pour défiler au clavier.
    pre: (props: ComponentPropsWithoutRef<'pre'>) => <pre tabIndex={0} {...props} />,
    Takeaway: ({ children }: { children?: ReactNode }) => (
      <div role="note" className="art-note">
        <strong>{labels.takeaway}</strong>
        {children}
      </div>
    ),
  };
}
