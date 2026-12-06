'use client';

import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import type { Locale } from '@/i18n/routing';

/**
 * Widget Cloudflare Turnstile, rendu seulement quand une clé de site existe (le formulaire ne
 * l'affiche pas sinon). Le script n'est chargé qu'une fois le formulaire utilisé (`active`) :
 * un visiteur qui n'écrit pas ne contacte jamais Cloudflare. Sa place est réservée d'avance.
 * Le jeton n'est valable qu'une fois : le formulaire réinitialise le widget après chaque envoi.
 */
const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
/** Attente maximale d'un jeton au moment de l'envoi (vérification encore en cours). */
const TOKEN_WAIT_MS = 8_000;

type TurnstileApi = {
  render(container: HTMLElement, options: Record<string, unknown>): string | undefined;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loading: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile')));
    script.onerror = () => {
      loading = null; // un nouvel affichage du formulaire pourra réessayer
      script.remove();
      reject(new Error('turnstile'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

type WidgetState = {
  widget: { api: TurnstileApi; id: string } | null;
  token: string;
  /** Script injoignable : inutile d'attendre un jeton. */
  failed: boolean;
  waiting: ((token: string) => void)[];
};

function settle(state: WidgetState, token: string) {
  state.token = token;
  for (const resolve of state.waiting.splice(0)) resolve(token);
}

export type TurnstileHandle = {
  /** Le jeton courant ; s'il n'est pas encore prêt, l'attend un moment. Chaîne vide à défaut. */
  token(): Promise<string>;
  /** Nouveau défi après un envoi : un jeton ne sert qu'une fois. */
  reset(): void;
};

type TurnstileProps = {
  siteKey: string;
  locale: Locale;
  /** false tant que le visiteur n'a pas touché au formulaire : ni script ni widget. */
  active: boolean;
  ref?: Ref<TurnstileHandle>;
};

export function Turnstile({ siteKey, locale, active, ref }: TurnstileProps) {
  const container = useRef<HTMLDivElement>(null);
  const state = useRef<WidgetState>({ widget: null, token: '', failed: false, waiting: [] });

  useEffect(() => {
    if (!active) return;
    const current = state.current;
    let cancelled = false;
    current.failed = false;
    loadTurnstile()
      .then((api) => {
        const element = container.current;
        if (cancelled || !element) return;
        const id = api.render(element, {
          sitekey: siteKey,
          language: locale,
          theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
          size: 'flexible',
          callback: (token: string) => settle(current, token),
          'expired-callback': () => {
            current.token = '';
          },
          // Erreur : Turnstile réessaie seul ; un envoi en attente part sans jeton.
          'error-callback': () => settle(current, ''),
        });
        if (id) current.widget = { api, id };
      })
      .catch(() => {
        // Script bloqué ou injoignable : l'envoi part sans jeton, l'API le refuse (403) et le
        // formulaire propose d'écrire directement.
        current.failed = true;
        settle(current, '');
      });
    return () => {
      cancelled = true;
      if (current.widget) current.widget.api.remove(current.widget.id);
      current.widget = null;
      current.token = '';
    };
  }, [siteKey, locale, active]);

  useImperativeHandle(
    ref,
    () => ({
      token() {
        const current = state.current;
        if (current.token || current.failed) return Promise.resolve(current.token);
        return new Promise<string>((resolve) => {
          current.waiting.push(resolve);
          window.setTimeout(() => resolve(current.token), TOKEN_WAIT_MS);
        });
      },
      reset() {
        const current = state.current;
        current.token = '';
        if (current.widget) current.widget.api.reset(current.widget.id);
      },
    }),
    [],
  );

  return <div ref={container} className="min-h-[65px]" />;
}
