'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useEffectEvent, useId, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { Avatar, type AvatarState } from '@/components/ui/Avatar';
import { getPathname } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { track, type AnalyticsEvents } from '@/lib/analytics';
import { askAssistant, historyFrom, type PanelMessage } from '@/lib/assistant/client';
import { QUESTION_MAX, type AssistantErrorCode, type AssistantSource } from '@/lib/assistant/protocol';

/** Rythme de la maquette : réflexion d'au moins 1,1 s, puis parole selon la longueur de la réponse. */
const THINKING_MIN_MS = 1100;
const speakingMs = (length: number) => Math.min(4200, 900 + 18 * length);
/** Sous 760 px, le panneau couvre la fenêtre : il devient modal, et suivre une source le ferme. */
const SMALL_SCREEN = '(max-width: 759px)';

const subscribeSmallScreen = (onChange: () => void) => {
  const query = window.matchMedia(SMALL_SCREEN);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
const isSmallScreen = () => window.matchMedia(SMALL_SCREEN).matches;
const SUGGESTIONS = ['skills', 'solvilo', 'publications', 'available', 'contact'] as const;

type Message = PanelMessage & { id: number; sources: AssistantSource[] };

export type AssistantPanelProps = {
  id: string;
  open: boolean;
  onClose: () => void;
};

/**
 * Panneau de l'assistant (Assistant.dc.html). Il reste monté une fois ouvert : le fermer le
 * masque seulement, la conversation demeure. Le fermer abandonne aussi la question en cours.
 *
 * L'avatar suit la conversation :
 * - listening : la saisie n'est pas vide ;
 * - thinking : de l'envoi jusqu'à la réponse, au moins 1,1 s ;
 * - speaking : pendant la réponse, puis selon sa longueur ;
 * - idle : sinon.
 */
export function AssistantPanel({ id, open, onClose }: AssistantPanelProps) {
  const t = useTranslations('assistant');
  const common = useTranslations('common');
  const locale = useLocale() as Locale;
  const inputId = useId();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [phase, setPhase] = useState<'thinking' | 'speaking' | null>(null);
  /** Une réponse en cours, jusqu'à son affichage complet : le journal est alors aria-busy. */
  const [pending, setPending] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  /** Hors de l'état, car lus par les rappels : la requête en cours, les minuteries, le compteur d'id. */
  const live = useRef({ controller: null as AbortController | null, timers: new Set<number>(), seq: 0 });

  const state: AvatarState = phase ?? (input ? 'listening' : 'idle');
  const status = { idle: t('aiIdle'), listening: t('aiListen'), thinking: t('aiThink'), speaking: t('aiSpeak') }[state];
  // Le formulaire de contact d'À propos, valable depuis toutes les pages (l'accueil n'a pas de #contact).
  const contact: AssistantSource = { label: common('nav.contact'), href: `${getPathname({ locale, href: '/a-propos' })}#contact` };

  function later(run: () => void, ms: number) {
    const { timers } = live.current;
    const timer = window.setTimeout(() => {
      timers.delete(timer);
      run();
    }, ms);
    timers.add(timer);
  }

  /** Abandonne la requête en cours et arrête les minuteries de réflexion et de parole. */
  function stop() {
    const current = live.current;
    current.controller?.abort();
    current.controller = null;
    for (const timer of current.timers) window.clearTimeout(timer);
    current.timers.clear();
  }

  function close() {
    stop();
    setPhase(null);
    setPending(false);
    onClose();
  }

  function ask(text: string, origin: AnalyticsEvents['assistant_question']) {
    const question = text.trim();
    const current = live.current;
    if (!question || current.controller) return;
    // Mesure d'audience : d'où vient la question (puce ou saisie), jamais son texte.
    track('assistant_question', origin);
    stop();
    const controller = new AbortController();
    current.controller = controller;
    current.seq += 2;
    const botId = current.seq;
    const history = historyFrom(messages);
    setMessages((list) => [...list, { id: botId - 1, who: 'me', text: question, sources: [] }]);
    setInput('');
    setPhase('thinking');
    setPending(true);

    let answer = '';
    let sources: AssistantSource[] = [];
    let outcome: 'done' | AssistantErrorCode | null = null;
    let ready = false;
    let speakingSince: number | null = null;

    const put = (message: Message) =>
      setMessages((list) =>
        list.some(({ id: other }) => other === botId) ? list.map((item) => (item.id === botId ? message : item)) : [...list, message],
      );
    const finish = () => {
      current.controller = null;
      setPending(false);
    };
    /** Met l'affichage à jour ; rien ne paraît avant la fin de la réflexion minimale. */
    const settle = () => {
      if (!ready || current.controller !== controller) return;
      if (outcome === 'done' && !answer.trim()) outcome = 'unavailable';
      if (outcome !== null && outcome !== 'done') {
        put({ id: botId, who: 'bot', text: t(outcome === 'limit' ? 'aiErrLimit' : 'aiErrDown'), sources: [contact], error: true });
        setPhase(null);
        finish();
        return;
      }
      if (!answer) return;
      if (speakingSince === null) {
        speakingSince = performance.now();
        setPhase('speaking');
      }
      put({ id: botId, who: 'bot', text: answer, sources: outcome === 'done' ? sources : [] });
      if (outcome === 'done') {
        finish();
        const end = speakingSince + speakingMs(answer.length);
        later(() => setPhase(null), Math.max(0, end - performance.now()));
      }
    };

    later(() => {
      ready = true;
      settle();
    }, THINKING_MIN_MS);
    void askAssistant({
      question,
      locale,
      history,
      signal: controller.signal,
      onEvent: (event) => {
        if (event.type === 'delta') answer += event.text;
        else if (event.type === 'sources') sources = event.sources;
        else if (event.type === 'done') outcome = 'done';
        else outcome = event.code;
        settle();
      },
    });
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    ask(input, { via: 'typed' });
  };

  const followSource = () => {
    if (window.matchMedia(SMALL_SCREEN).matches) close();
  };

  // Échap ferme le panneau, sauf si une fenêtre modale (fiche projet) est ouverte par-dessus.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    close();
  });
  useEffect(() => {
    if (!open) return;
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [open]);

  // À l'ouverture : la saisie prend le focus, le journal montre le dernier message.
  useEffect(() => {
    if (!open) return;
    const list = log.current;
    if (list) list.scrollTop = list.scrollHeight;
    field.current?.focus({ preventScroll: true });
  }, [open]);

  // Le défilement suit le bas du journal.
  useEffect(() => {
    const list = log.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, phase]);

  // Plein écran sur mobile : le panneau suit la partie visible de la fenêtre, que le clavier réduit.
  useEffect(() => {
    const viewport = window.visualViewport;
    const node = panel.current;
    if (!open || !viewport || !node) return;
    const fit = () => {
      node.style.setProperty('--yv-ai-top', `${viewport.offsetTop}px`);
      node.style.setProperty('--yv-ai-height', `${viewport.height}px`);
    };
    fit();
    viewport.addEventListener('resize', fit);
    viewport.addEventListener('scroll', fit);
    return () => {
      viewport.removeEventListener('resize', fit);
      viewport.removeEventListener('scroll', fit);
    };
  }, [open]);

  // Sous 760 px, le panneau couvre la page : c'est une fenêtre modale. Le reste de la page devient
  // inerte (ni la touche Tab ni un lecteur d'écran n'y vont) tant qu'il est ouvert ; au-delà, le
  // panneau reste un compagnon non modal, comme dans la maquette.
  const small = useSyncExternalStore(subscribeSmallScreen, isSmallScreen, () => false);
  const modal = open && small;
  useEffect(() => {
    const node = panel.current;
    if (!modal || !node) return;
    const others = [...document.body.children].filter(
      (element) => element !== node && !element.contains(node) && element.tagName !== 'SCRIPT' && !element.hasAttribute('inert'),
    );
    for (const element of others) element.setAttribute('inert', '');
    return () => {
      for (const element of others) element.removeAttribute('inert');
    };
  }, [modal]);

  // Démontage (changement de langue) : rien ne doit survivre.
  useEffect(() => {
    const current = live.current;
    return () => {
      current.controller?.abort();
      for (const timer of current.timers) window.clearTimeout(timer);
    };
  }, []);

  return (
    <div ref={panel} id={id} className="yv-ai-panel" role="dialog" aria-modal={modal} aria-label={t('aiTitle')} hidden={!open}>
      <div className="yv-ai-head">
        <Avatar size={46} state={state} />
        <div className="yv-ai-id">
          <span className="yv-ai-title">
            {t('aiTitle')}
            <span className="yv-ai-badge">{t('aiBadge')}</span>
          </span>
          <span className="yv-ai-status" aria-live="polite">
            {status}
          </span>
        </div>
        <button type="button" className="yv-ai-close" aria-label={t('aiClose')} onClick={close}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <div ref={log} className="yv-ai-msgs" role="log" aria-live="polite" aria-label={t('aiLog')} aria-busy={pending}>
        <div className="yv-ai-b" data-who="bot">
          <span className="yv-sr">{t('aiBot')} </span>
          {t('greeting')}
        </div>
        {messages.map((message, index) => (
          <div
            key={message.id}
            className="yv-ai-b"
            data-who={message.who}
            data-new={index === messages.length - 1 ? 'true' : undefined}
          >
            <span className="yv-sr">{message.who === 'me' ? t('aiMe') : t('aiBot')} </span>
            {message.text}
            {message.sources.length > 0 && (
              <span className="yv-ai-src">
                {message.sources.map((source) => (
                  <Link key={source.href} href={source.href} onClick={followSource}>
                    {source.label}
                  </Link>
                ))}
              </span>
            )}
          </div>
        ))}
        {phase === 'thinking' && (
          <div className="yv-ai-typing">
            <span className="yv-ai-tdot" aria-hidden="true" />
            <span className="yv-ai-tdot" aria-hidden="true" />
            <span className="yv-ai-tdot" aria-hidden="true" />
            <span className="yv-sr">{t('aiTyping')}</span>
          </div>
        )}
        {messages.length === 0 && !pending && (
          <div className="yv-ai-chips">
            {SUGGESTIONS.map((key) => (
              <button key={key} type="button" className="yv-ai-chip" onClick={() => ask(t(`suggestions.${key}`), { via: 'suggestion', topic: key })}>
                {t(`suggestions.${key}`)}
              </button>
            ))}
          </div>
        )}
      </div>

      <form className="yv-ai-form" onSubmit={submit}>
        <label className="yv-sr" htmlFor={inputId}>
          {t('aiPh')}
        </label>
        <input
          ref={field}
          id={inputId}
          className="yv-ai-in"
          type="text"
          autoComplete="off"
          maxLength={QUESTION_MAX}
          placeholder={t('aiPh')}
          value={input}
          onChange={(event) => setInput(event.target.value)}
        />
        <button type="submit" className="yv-ai-send yv-btn yv-primary" aria-label={t('aiSend')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" />
          </svg>
        </button>
      </form>
      <p className="yv-ai-note">{t('aiNote')}</p>
    </div>
  );
}
