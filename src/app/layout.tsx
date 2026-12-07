import type { ReactNode } from 'react';

/**
 * Mise en page racine, qui passe la main : chaque langue a son <html> dans
 * app/[locale]/layout.tsx ; app/not-found.tsx (404 bilingue) et app/global-not-found.tsx ont le leur.
 * Next.js exige ce fichier dès qu'un not-found.tsx existe à la racine (next-intl).
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
