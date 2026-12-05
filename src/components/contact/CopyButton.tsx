'use client';

import { Icon } from '@/components/ui/Icon';

type CopyButtonProps = {
  /** Nom accessible : « Copier yvan@… ». */
  label: string;
  /** Info-bulle : « Copier », ou « Copié » juste après la copie. */
  title: string;
  done: boolean;
  onCopy: () => void;
};

/** Petit bouton rond des coordonnées ; l'annonce « Copié » est faite par ContactChannels. */
export function CopyButton({ label, title, done, onCopy }: CopyButtonProps) {
  return (
    <button
      type="button"
      onClick={onCopy}
      aria-label={label}
      title={title}
      className="yv-copy inline-flex h-8 w-8 flex-[0_0_32px] cursor-pointer items-center justify-center rounded-full border border-border bg-transparent p-0"
      style={{ color: done ? 'var(--link)' : 'var(--fg)' }}
    >
      <Icon
        name={done ? 'ok' : 'copy'}
        size={15}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </button>
  );
}
