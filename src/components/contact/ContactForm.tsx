'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import type { Locale } from '@/i18n/routing';
import { track } from '@/lib/analytics';
import {
  CONTACT_FIELDS,
  CONTACT_LIMITS,
  CONTACT_SUBJECTS,
  readContactErrors,
  type ContactData,
  type ContactErrors,
  type ContactField,
  type ContactSubject,
} from '@/lib/contact/fields';
import { Turnstile, type TurnstileHandle } from './Turnstile';

type Validation = typeof import('@/lib/contact/validate');
let validation: Validation | null = null;
let validationRequest: Promise<Validation> | null = null;

/**
 * Validation du formulaire (Zod, le plus gros paquet du site) : demandée au premier focus dans le
 * formulaire, et non avec la page. Une fois arrivée, l'envoi s'en sert sans attendre ; un échec de
 * chargement n'est pas retenu, l'envoi suivant réessaie.
 */
function loadValidation(): Promise<Validation> {
  validationRequest ??= import('@/lib/contact/validate').then(
    (module) => (validation = module),
    (error: unknown) => {
      validationRequest = null;
      throw error;
    },
  );
  return validationRequest;
}

type Values = { name: string; mail: string; subj: ContactSubject | ''; msg: string; ok: boolean };
const EMPTY: Values = { name: '', mail: '', subj: '', msg: '', ok: false };

type Status = 'idle' | 'loading' | 'sent' | 'unavailable' | 'rate';
type FocusTarget = 'summary' | 'notice' | 'sent' | 'name';
type Outcome = { status: 'sent' | 'unavailable' | 'rate' } | { status: 'invalid'; errors: ContactErrors };

/** Ce qui accompagne les champs : le champ piège s'il est rempli, le jeton Turnstile s'il existe. */
type Extras = { website?: string; turnstile?: string };

/**
 * Envoi à POST /api/contact. 200 : envoyé ; 400 : erreurs par champ ; 429 : trop d'envois.
 * Tout le reste (503 sans SMTP, 403 Turnstile refusé, réponse qui n'est pas du JSON, réseau
 * coupé) : on propose d'écrire directement.
 */
async function post(data: ContactData & Extras): Promise<Outcome> {
  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const body: unknown = await response.json().catch(() => undefined);
    if (body === undefined) return { status: 'unavailable' };
    if (response.ok) return { status: 'sent' };
    if (response.status === 429) return { status: 'rate' };
    if (response.status === 400) {
      const errors = readContactErrors((body as { errors?: unknown } | null)?.errors);
      if (Object.keys(errors).length > 0) return { status: 'invalid', errors };
    }
    return { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}

const inputClass =
  'yv-in box-border w-full rounded-[10px] border bg-surface2 font-sans text-[16px] text-fg';
const labelClass = 'text-[13px] font-semibold tracking-[0.06em] uppercase';
/** Notes de l'envoi sans JavaScript : yv-note les cache, sauf la cible de l'adresse (contact.css). */
const noteClass = 'yv-note m-0 rounded-[12px] border px-4 py-3 text-[14px] leading-[1.5]';

function Required() {
  return (
    <span className="text-accent" aria-hidden="true">
      *
    </span>
  );
}

type ContactFormProps = {
  /** Adresse proposée quand l'envoi est impossible (profile.contactEmail). */
  email: string;
  /** Adresse de la mention RGPD : la professionnelle quand elle existe, comme dans le pied de page. */
  legalEmail: string;
  locale: Locale;
  /** Page d'origine, où revient un envoi sans JavaScript. */
  page: 'home' | 'about';
  /** Clé de site Turnstile ; vide : pas de widget. */
  turnstileSiteKey: string;
};

/** Formulaire « Envoyez-moi un message » (Home.dc.html #message), partagé avec À propos. */
export function ContactForm({ email, legalEmail, locale, page, turnstileSiteKey }: ContactFormProps) {
  const t = useTranslations('contact');
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<Status>('idle');
  const [sent, setSent] = useState<ContactData | null>(null);
  // Premier focus dans le formulaire : c'est seulement alors que Turnstile et la validation se chargent.
  const [engaged, setEngaged] = useState(false);

  // Focus après le rendu qui fait apparaître sa cible (résumé, avis, confirmation, premier champ).
  // La cible est notée AVANT les changements d'état : un envoi rejoué par React après
  // l'hydratation peut afficher le résumé dès le premier setState.
  const focusNext = useRef<FocusTarget | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const sentRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  // Envoi en attente de la validation : un second envoi (double clic) est ignoré entre-temps.
  const waiting = useRef(false);
  // Champ piège, non contrôlé : sa valeur n'est lue qu'au moment de l'envoi.
  const trapRef = useRef<HTMLInputElement>(null);
  const captcha = useRef<TurnstileHandle>(null);
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    const element = { summary: summaryRef, notice: noticeRef, sent: sentRef, name: nameRef }[target].current;
    if (!element) return; // rendu intermédiaire : la cible n'est pas encore là
    focusNext.current = null;
    element.focus();
  });

  // Saisie faite avant le démarrage de l'application (réseau lent) ou pendant l'hydratation : le
  // navigateur la garde à l'écran, mais React ne l'a pas vue passer et le rendu suivant
  // l'effacerait. On la reprend une fois, au montage ; elle vaut premier usage du formulaire.
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const fields = formRef.current?.elements;
    if (!fields) return;
    const read = (name: string) => (fields.namedItem(name) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null)?.value ?? '';
    const subj = read('subj');
    const typed: Values = {
      name: read('name'),
      mail: read('mail'),
      subj: (CONTACT_SUBJECTS as readonly string[]).includes(subj) ? (subj as ContactSubject) : '',
      msg: read('msg'),
      ok: (fields.namedItem('ok') as HTMLInputElement | null)?.checked ?? false,
    };
    if (!typed.name && !typed.mail && !typed.subj && !typed.msg && !typed.ok) return;
    setValues(typed);
    setEngaged(true);
    loadValidation().catch(() => undefined);
  }, []);

  const update = (key: keyof Values) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const target = event.currentTarget;
    const value = target instanceof HTMLInputElement && target.type === 'checkbox' ? target.checked : target.value;
    setValues((current) => ({ ...current, [key]: value }) as Values);
    setErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key as ContactField];
      return next;
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === 'loading' || waiting.current) return;
    let rules = validation;
    if (!rules) {
      waiting.current = true;
      try {
        rules = await loadValidation();
      } catch {
        // Réseau coupé : on propose d'écrire directement, comme pour un envoi impossible.
        focusNext.current = 'notice';
        setStatus('unavailable');
        return;
      } finally {
        waiting.current = false;
      }
    }
    const result = rules.validateContact({ ...values, locale });
    if (!result.ok) {
      track('contact_form_submit', { result: 'invalid' });
      focusNext.current = 'summary';
      setErrors(result.errors);
      setStatus('idle');
      return;
    }
    setErrors({});
    setStatus('loading');
    const extras: Extras = {};
    const trap = trapRef.current?.value ?? '';
    if (trap) extras.website = trap;
    if (turnstileSiteKey) extras.turnstile = (await captcha.current?.token()) ?? '';
    const outcome = await post({ ...result.data, ...extras });
    track('contact_form_submit', { result: outcome.status });
    captcha.current?.reset();
    if (outcome.status === 'invalid') {
      focusNext.current = 'summary';
      setErrors(outcome.errors);
      setStatus('idle');
    } else if (outcome.status === 'sent') {
      focusNext.current = 'sent';
      setSent(result.data);
      setStatus('sent');
    } else {
      focusNext.current = 'notice';
      setStatus(outcome.status);
    }
  };

  const reset = () => {
    focusNext.current = 'name';
    setValues(EMPTY);
    setErrors({});
    setSent(null);
    setStatus('idle');
  };

  const mailLink = (chunks: ReactNode) => (
    <a className="yv-ul font-medium wrap-anywhere" href={`mailto:${email}`}>
      {chunks}
    </a>
  );
  const lowerFirst = (text: string) => text.charAt(0).toLocaleLowerCase(locale) + text.slice(1);

  if (status === 'sent' && sent) {
    const subject = sent.subj ? lowerFirst(t(`subjects.${sent.subj}`)) : t('noSubj');
    return (
      <div ref={sentRef} className="flex flex-col items-start gap-3.5 px-0 py-2" role="status" tabIndex={-1}>
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-lime text-ink" aria-hidden="true">
          <Icon name="ok" size={26} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        </span>
        <h3 className="m-0 font-display text-[26px] font-semibold">{t('sentTitle')}</h3>
        <p className="m-0 text-[16px] leading-[1.6] text-muted">{t('sent', { name: sent.name, subject, email: sent.mail })}</p>
        <button
          type="button"
          onClick={reset}
          className="yv-btn h-12 cursor-pointer rounded-full border border-fg bg-transparent px-5 font-sans text-[15px] font-medium text-fg"
        >
          {t('sentAgain')}
        </button>
      </div>
    );
  }

  const invalid = CONTACT_FIELDS.filter((field) => errors[field]);
  const summary =
    invalid.length > 0
      ? t('errSum', { count: invalid.length, list: invalid.map((field) => t(`errNames.${field}`)).join(', ') })
      : null;
  const notice = status === 'unavailable' || status === 'rate' ? status : null;
  const loading = status === 'loading';
  const border = (field: ContactField) => (errors[field] ? 'border-err' : 'border-field');
  const describedBy = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(' ') || undefined;
  const error = (field: ContactField, className = '') =>
    errors[field] ? (
      <span className={`text-[13px] text-err ${className}`} id={`f-${field}-err`}>
        {t(errors[field])}
      </span>
    ) : null;

  return (
    // Sans JavaScript, l'envoi part en POST vers l'API (jamais en GET : le message finirait dans l'adresse).
    <form
      ref={formRef}
      method="post"
      action="/api/contact"
      noValidate
      onSubmit={submit}
      onFocus={() => {
        setEngaged(true);
        loadValidation().catch(() => undefined);
      }}
      aria-labelledby="f-title"
      className="flex flex-col gap-5.5"
    >
      {/* Retour d'un envoi sans JavaScript : seule la note que vise l'adresse s'affiche (:target). */}
      <p id="envoi-ok" className={`${noteClass} border-lime`}>
        {t('noJsSent')}
      </p>
      <p id="envoi-invalide" className={`${noteClass} border-err`}>
        {t('noJsInvalid')}
      </p>
      <p id="envoi-limite" className={`${noteClass} border-err`}>
        {t.rich('errRate', { email, mail: mailLink })}
      </p>
      <p id="envoi-indisponible" className={`${noteClass} border-err`}>
        {t.rich('errUnavailable', { email, mail: mailLink })}
      </p>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="page" value={page} />
      <div className="yv-trap" aria-hidden="true">
        <label htmlFor="f-website">{t('trapLabel')}</label>
        <input ref={trapRef} id="f-website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
      <div className="flex flex-col gap-1.5">
        <h3 id="f-title" className="m-0 font-display text-[26px] font-semibold tracking-[-0.01em]">
          {t('fTitle')}
        </h3>
        <p className="m-0 text-[14px] text-muted">
          {t('fIntro1')} <span className="text-accent">*</span> {t('fIntro2')}
        </p>
      </div>
      {summary ? (
        <div ref={summaryRef} tabIndex={-1} role="alert" className="rounded-[12px] border border-err px-4 py-3 text-[14px] leading-[1.5]">
          {summary}
        </div>
      ) : null}
      {notice ? (
        <div ref={noticeRef} tabIndex={-1} role="alert" className="rounded-[12px] border border-err px-4 py-3 text-[14px] leading-[1.5]">
          {t.rich(notice === 'rate' ? 'errRate' : 'errUnavailable', { email, mail: mailLink })}
        </div>
      ) : null}
      <div className="yv-stack grid grid-cols-[repeat(2,minmax(0,1fr))] gap-4">
        <div className="flex flex-col gap-1.5">
          <label className={labelClass} htmlFor="f-name">
            {t('fName')}
            <Required />
          </label>
          <span className="relative block">
            <input
              ref={nameRef}
              id="f-name"
              name="name"
              type="text"
              autoComplete="name"
              maxLength={CONTACT_LIMITS.name}
              placeholder={t('fNamePh')}
              value={values.name}
              onChange={update('name')}
              aria-required="true"
              aria-invalid={errors.name ? 'true' : 'false'}
              aria-describedby={describedBy(errors.name && 'f-name-err')}
              className={`${inputClass} ${border('name')} h-12.5 pr-11 pl-3.5`}
            />
            <Icon
              name="user"
              size={18}
              className="pointer-events-none absolute top-4 right-3.5 text-muted"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </span>
          {error('name')}
        </div>
        <div className="flex flex-col gap-1.5">
          <label className={labelClass} htmlFor="f-mail">
            {t('fMail')}
            <Required />
          </label>
          <span className="relative block">
            <input
              id="f-mail"
              name="mail"
              type="email"
              autoComplete="email"
              maxLength={CONTACT_LIMITS.mail}
              placeholder={t('fMailPh')}
              value={values.mail}
              onChange={update('mail')}
              aria-required="true"
              aria-invalid={errors.mail ? 'true' : 'false'}
              aria-describedby={describedBy(errors.mail && 'f-mail-err')}
              className={`${inputClass} ${border('mail')} h-12.5 pr-11 pl-3.5`}
            />
            <Icon
              name="mail"
              size={18}
              className="pointer-events-none absolute top-4 right-3.5 text-muted"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </span>
          {error('mail')}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className={labelClass} htmlFor="f-subj">
          {t('fSubj')}
        </label>
        <select
          id="f-subj"
          name="subj"
          value={values.subj}
          onChange={update('subj')}
          className={`${inputClass} border-field h-12.5 px-3.5`}
        >
          <option value="">{t('subjPh')}</option>
          {CONTACT_SUBJECTS.map((subject) => (
            <option key={subject} value={subject}>
              {t(`subjects.${subject}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className={labelClass} htmlFor="f-msg">
          {t('fMsg')}
          <Required />
        </label>
        <textarea
          id="f-msg"
          name="msg"
          rows={6}
          maxLength={CONTACT_LIMITS.msg}
          placeholder={t('fMsgPh')}
          value={values.msg}
          onChange={update('msg')}
          aria-required="true"
          aria-invalid={errors.msg ? 'true' : 'false'}
          aria-describedby={describedBy(errors.msg && 'f-msg-err', 'f-msg-count')}
          className={`${inputClass} ${border('msg')} p-3.5 leading-[1.5] [resize:vertical]`}
        />
        <span className="flex justify-between gap-3">
          {error('msg')}
          <span className="ml-auto text-[13px] text-muted tabular-nums" id="f-msg-count">
            {t('msgCount', { count: values.msg.length })}
          </span>
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <label className="grid cursor-pointer grid-cols-[22px_minmax(0,1fr)] items-start gap-2.5 text-[15px] leading-[1.5]">
          <input
            id="f-ok"
            name="ok"
            type="checkbox"
            value="true"
            checked={values.ok}
            onChange={update('ok')}
            aria-required="true"
            aria-invalid={errors.ok ? 'true' : 'false'}
            aria-describedby={describedBy(errors.ok && 'f-ok-err', 'f-legal')}
            className="mx-0 mt-0.5 mb-0 h-4.5 w-4.5 [accent-color:#C6F15B]"
          />
          <span>
            {t('fOk')}
            <Required />
          </span>
        </label>
        {error('ok', 'pl-8')}
        <p className="m-0 pl-8 text-[12px] leading-[1.6] text-muted" id="f-legal">
          {t('fLegal', { email: legalEmail })}
        </p>
      </div>
      {turnstileSiteKey ? <Turnstile ref={captcha} siteKey={turnstileSiteKey} locale={locale} active={engaged} /> : null}
      <button
        type="submit"
        aria-busy={loading}
        className="yv-btn yv-primary flex h-13.5 cursor-pointer items-center justify-center gap-2.5 rounded-[14px] border-none bg-lime font-sans text-[15px] font-semibold tracking-[0.06em] text-ink uppercase [--focus:#C6F15B]"
      >
        {loading ? (
          <span
            className="yv-spinner box-border h-4.5 w-4.5 rounded-full border-[2.5px] border-ink [border-right-color:transparent]"
            aria-hidden="true"
          />
        ) : null}
        {loading ? t('sending') : t('send')}
        {loading ? null : (
          <Icon name="send" size={18} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        )}
      </button>
    </form>
  );
}
