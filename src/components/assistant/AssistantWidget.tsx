'use client';

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { startTransition, useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { track } from '@/lib/analytics';

/** Un seul chargeur, partagé par next/dynamic et le préchargement (survol, focus du lanceur). */
const loadPanel = () => import('./AssistantPanel').then((module) => module.AssistantPanel);
const AssistantPanel = dynamic(loadPanel, { ssr: false });

const PANEL_ID = 'yv-ai-panel';

/**
 * Lanceur de l'assistant, en bas à droite de chaque page. Le code du panneau n'est chargé qu'à la
 * première intention (survol, focus), puis le panneau reste monté : fermé, il est seulement masqué.
 * À la fermeture, le focus revient au lanceur s'il était dans le panneau.
 */
export function AssistantWidget() {
  const t = useTranslations('assistant');
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // À la fermeture, le focus revient au lanceur s'il était dans le panneau, désormais masqué. Ailleurs
  // (Échap pressé depuis la page, le formulaire…), il reste en place.
  useEffect(() => {
    if (wasOpen.current && !open) {
      const active = document.activeElement;
      if (!active || active === document.body || document.getElementById(PANEL_ID)?.contains(active)) {
        launcher.current?.focus();
      }
    }
    wasOpen.current = open;
  }, [open]);

  const preload = () => {
    void loadPanel();
  };

  return (
    <>
      <button
        ref={launcher}
        type="button"
        className="yv-ai-launch"
        data-open={open ? 'true' : 'false'}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={mounted ? PANEL_ID : undefined}
        aria-label={t('aiOpen')}
        onPointerEnter={preload}
        onFocus={preload}
        onClick={() => {
          track('assistant_open');
          startTransition(() => {
            setMounted(true);
            setOpen(true);
          });
        }}
      >
        <Avatar size={44} />
        <span className="yv-ai-lbl">{t('aiOpen')}</span>
        <span className="yv-ai-dot" aria-hidden="true" />
      </button>
      {mounted && <AssistantPanel id={PANEL_ID} open={open} onClose={() => setOpen(false)} />}
    </>
  );
}
