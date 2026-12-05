import { useEffect, useRef, useState } from 'react';

/**
 * Copie dans le presse-papiers (composants client) : `copied` vaut la dernière valeur copiée,
 * pendant `duration` ms. Pas de confirmation sans copie réelle (contexte non sécurisé,
 * permission refusée).
 */
export function useCopy(duration = 2200) {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = (value: string) => {
    navigator.clipboard?.writeText(value).then(
      () => {
        setCopied(value);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(null), duration);
      },
      () => undefined,
    );
  };

  return { copied, copy };
}
