// POST /api/contact : validation, anti-spam, puis envoi des deux e-mails.
//
// Deux formats d'entrée :
//  - JSON, envoyé par le formulaire avec JavaScript : réponses JSON
//    (200 { ok }, 400 { errors }, 403, 413, 429, 502, 503) ;
//  - formulaire encodé, envoyé sans JavaScript : redirection 303 vers la page d'origine,
//    avec une ancre #envoi-… dont la note s'affiche par :target.
// Les réponses ne donnent jamais le détail d'une erreur SMTP ; le journal ne contient que des
// événements d'une liste fixe, sans aucune donnée du visiteur.
import { routing, type Locale } from '@/i18n/routing';
import { known } from '@/lib/content/missing';
import { getProfile } from '@/lib/content/resolve';
import { SITE_URL } from '@/lib/site';
import { clientIp } from './client-ip';
import { readContactConfig, type ContactConfig } from './config';
import { ContactSendError, sendContactEmails, type SendOptions } from './mailer';
import { createRateLimiter } from './rate-limit';
import { verifyTurnstile } from './turnstile';
import { validateContact, type ContactData } from './validate';

/** Taille maximale du corps : un message fait au plus 500 caractères. */
export const MAX_BODY_BYTES = 16 * 1024;

/**
 * Accusés de réception par jour, tous visiteurs confondus. L'accusé part vers l'adresse saisie et
 * reprend un extrait du message : sans plafond, des robots aux adresses IP nombreuses pourraient
 * s'en servir pour écrire à des tiers depuis le compte Gmail. Au-delà, la notification part seule.
 */
export const ACK_DAILY_LIMIT = 50;

export type ContactEvent =
  | 'sent'
  | 'sent_without_ack'
  | 'sent_ack_limited'
  | 'honeypot'
  | 'invalid'
  | 'smtp_missing'
  | 'rate_limited'
  | 'turnstile_refused'
  | 'cross_origin'
  | 'too_large'
  | 'smtp_error'
  | 'error';

export type ContactDeps = {
  readConfig: () => ContactConfig;
  limiter: { hit(key: string): boolean };
  /** Plafond global des accusés de réception (une seule clé). */
  ackLimiter: { hit(key: string): boolean };
  verify: (input: { token: string; ip: string; secret: string }) => Promise<boolean>;
  send: (data: ContactData, options: SendOptions) => Promise<{ acknowledged: boolean }>;
  /** `detail` ne porte qu'un code d'erreur SMTP (EAUTH, ETIMEDOUT…). */
  log: (event: ContactEvent, detail?: string) => void;
};

/** Issue d'un envoi sans JavaScript : l'ancre de la note à afficher. */
type Outcome = 'ok' | 'invalid' | 'limit' | 'unavailable';
const ANCHORS: Record<Outcome, string> = {
  ok: 'envoi-ok',
  invalid: 'envoi-invalide',
  limit: 'envoi-limite',
  unavailable: 'envoi-indisponible',
};

const defaultLog: ContactDeps['log'] = (event, detail) => {
  console.info(`contact: ${event}${detail ? ` ${detail}` : ''}`);
};

/** Lit le corps sans dépasser `limit` octets ; null au-delà. */
async function readBody(request: Request, limit: number): Promise<string | null> {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/** Un Origin présent et lisible doit désigner l'hôte qui reçoit la requête. */
function crossOrigin(headers: Headers): boolean {
  const origin = headers.get('origin');
  const host = headers.get('host');
  if (!origin || origin === 'null' || !host) return false;
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (routing.locales as readonly string[]).includes(value);

/** Page où renvoyer un envoi sans JavaScript : l'accueil ou À propos, dans sa langue. */
function pagePath(locale: Locale, page: unknown): string {
  return page === 'about' ? `/${locale}${routing.pathnames['/a-propos'][locale]}` : `/${locale}`;
}

type Fields = Record<string, unknown>;

function formFields(raw: string): Fields {
  const params = new URLSearchParams(raw);
  const ok = params.get('ok');
  return {
    name: params.get('name') ?? '',
    mail: params.get('mail') ?? '',
    subj: params.get('subj') ?? '',
    msg: params.get('msg') ?? '',
    ok: ok === 'true' || ok === 'on',
    locale: params.get('locale') ?? '',
    page: params.get('page') ?? '',
    website: params.get('website') ?? '',
    turnstile: params.get('cf-turnstile-response') ?? '',
  };
}

function jsonFields(raw: string): Fields | null {
  try {
    const value: unknown = JSON.parse(raw);
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Fields) : null;
  } catch {
    return null;
  }
}

const noStore = { 'Cache-Control': 'no-store' };
const jsonReply = (status: number, body: object) => Response.json(body, { status, headers: noStore });

export function createContactHandler(overrides: Partial<ContactDeps> = {}): (request: Request) => Promise<Response> {
  const deps: ContactDeps = {
    readConfig: () => readContactConfig(),
    // Une seule instance par processus : la limite vaut pour tous les envois.
    limiter: createRateLimiter({ limit: 5, windowMs: 60 * 60 * 1000 }),
    ackLimiter: createRateLimiter({ limit: ACK_DAILY_LIMIT, windowMs: 24 * 60 * 60 * 1000, maxKeys: 1 }),
    verify: (input) => verifyTurnstile(input),
    send: (data, options) => sendContactEmails(data, options),
    log: defaultLog,
    ...overrides,
  };

  return async function handleContact(request: Request): Promise<Response> {
    const type = request.headers.get('content-type') ?? '';
    const viaForm = type.includes('application/x-www-form-urlencoded');
    let locale: Locale = routing.defaultLocale;
    let page: unknown = 'home';

    const reply = (outcome: Outcome, status: number, body: object): Response =>
      viaForm
        ? new Response(null, {
            status: 303,
            headers: { ...noStore, Location: `${pagePath(locale, page)}#${ANCHORS[outcome]}` },
          })
        : jsonReply(status, body);

    try {
      if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
        deps.log('too_large');
        return reply('unavailable', 413, { ok: false });
      }
      if (crossOrigin(request.headers)) {
        deps.log('cross_origin');
        return reply('unavailable', 403, { ok: false });
      }
      const raw = await readBody(request, MAX_BODY_BYTES);
      if (raw === null) {
        deps.log('too_large');
        return reply('unavailable', 413, { ok: false });
      }
      const fields = viaForm ? formFields(raw) : type.includes('application/json') ? jsonFields(raw) : null;
      if (!fields) return jsonReply(400, { errors: {} });
      if (isLocale(fields.locale)) locale = fields.locale;
      page = fields.page;

      // Champ piège rempli : un robot. On simule un succès, sans rien envoyer ni compter.
      if (typeof fields.website === 'string' && fields.website.trim() !== '') {
        deps.log('honeypot');
        return reply('ok', 200, { ok: true });
      }

      const result = validateContact(fields);
      if (!result.ok) {
        deps.log('invalid');
        return reply('invalid', 400, { errors: result.errors });
      }

      const config = deps.readConfig();
      if (!config.smtp) {
        deps.log('smtp_missing');
        return reply('unavailable', 503, { ok: false });
      }

      const ip = clientIp(request.headers);
      if (!deps.limiter.hit(ip)) {
        deps.log('rate_limited');
        return reply('limit', 429, { ok: false });
      }

      if (config.turnstile) {
        const token = typeof fields.turnstile === 'string' ? fields.turnstile : '';
        if (!(await deps.verify({ token, ip, secret: config.turnstile.secret }))) {
          deps.log('turnstile_refused');
          return reply('unavailable', 403, { ok: false });
        }
      }

      const profile = getProfile(result.data.locale, false);
      const acknowledge = deps.ackLimiter.hit('all');
      const { acknowledged } = await deps.send(result.data, {
        smtp: config.smtp,
        to: config.to,
        legalEmail: known(profile.proEmail) ?? profile.contactEmail,
        siteUrl: SITE_URL,
        acknowledge,
      });
      deps.log(!acknowledge ? 'sent_ack_limited' : acknowledged ? 'sent' : 'sent_without_ack');
      return reply('ok', 200, { ok: true });
    } catch (error) {
      if (error instanceof ContactSendError) {
        deps.log('smtp_error', error.code);
        return reply('unavailable', 502, { ok: false });
      }
      deps.log('error');
      return reply('unavailable', 503, { ok: false });
    }
  };
}
