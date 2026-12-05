'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import type { IconName } from '@/lib/icons';
import { CopyButton } from './CopyButton';

export type ChannelValue = {
  text: string;
  /** null : emplacement de développement, affiché sans lien. */
  href: string | null;
  note?: string;
  copy: boolean;
};
export type Channel = { label: string; icon: IconName; values: ChannelValue[] };

/** Grille « Comment me contacter ? » ; une seule zone annonce la copie, pour tout le bloc. */
export function ContactChannels({ channels }: { channels: Channel[] }) {
  const t = useTranslations('contact');
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = (value: string) => {
    // Pas de confirmation sans copie réelle (contexte non sécurisé, permission refusée).
    navigator.clipboard?.writeText(value).then(
      () => {
        setCopied(value);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(null), 2200);
      },
      () => undefined,
    );
  };

  return (
    <>
      <ul className="yv-cgrid m-0 grid list-none grid-cols-[repeat(2,minmax(0,1fr))] gap-2.5 p-0">
        {channels.map((channel) => (
          <li key={channel.label} className="box-border flex min-w-0 flex-col gap-1 rounded-[14px] border border-hair bg-surface2 px-3 py-2.5">
            <span className="flex items-center gap-2 text-[12px] text-muted">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-bg text-accent" aria-hidden="true">
                <Icon name={channel.icon} size={13} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
              </span>
              {channel.label}
            </span>
            {channel.values.map((value) => (
              <div key={value.text} className="flex min-h-8 items-center justify-between gap-1.5">
                <span className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0">
                  {value.href ? (
                    <a
                      className="yv-ul yv-cval text-[14px] font-medium wrap-anywhere"
                      href={value.href}
                      {...(/^https?:/.test(value.href) ? { target: '_blank', rel: 'noopener' } : {})}
                    >
                      {value.text}
                    </a>
                  ) : (
                    <span className="text-[14px] font-medium wrap-anywhere text-muted">{value.text}</span>
                  )}
                  {value.note ? <span className="text-[12px] text-muted">{value.note}</span> : null}
                </span>
                {value.copy ? (
                  <CopyButton
                    label={t('copyAria', { value: value.text })}
                    title={copied === value.text ? t('copied') : t('copy')}
                    done={copied === value.text}
                    onCopy={() => copy(value.text)}
                  />
                ) : null}
              </div>
            ))}
          </li>
        ))}
      </ul>
      <span className="yv-sr" role="status">
        {copied ? t('copiedStatus') : ''}
      </span>
    </>
  );
}
