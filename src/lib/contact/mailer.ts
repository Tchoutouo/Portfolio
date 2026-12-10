// Envoi des deux e-mails du formulaire par SMTP (Gmail), avec Nodemailer.
import nodemailer from 'nodemailer';
import type { SmtpConfig } from './config';
import { renderAcknowledgment, renderNotification } from './emails';
import type { ContactData } from './validate';

export type MailAddress = { name: string; address: string };
export type MailMessage = {
  from: MailAddress;
  to: string | MailAddress;
  replyTo?: MailAddress;
  subject: string;
  html: string;
  text: string;
};
export type MailTransport = { sendMail(message: MailMessage): Promise<unknown>; close?(): void };
export type TransportOptions = {
  host: string;
  port: number;
  secure: boolean;
  auth: { user: string; pass: string };
  connectionTimeout: number;
  greetingTimeout: number;
  socketTimeout: number;
};

/**
 * La notification n'a pas pu partir. Le message ne dit jamais pourquoi : seul `code` (par
 * exemple EAUTH ou ETIMEDOUT, sans donnée personnelle) peut être journalisé.
 */
export class ContactSendError extends Error {
  readonly code: string;
  constructor(cause: unknown) {
    super('notification non envoyée', { cause });
    this.name = 'ContactSendError';
    const code = (cause as { code?: unknown } | null)?.code;
    this.code = typeof code === 'string' && /^[A-Z_]{2,32}$/.test(code) ? code : 'UNKNOWN';
  }
}

const defaultTransport = (options: TransportOptions): MailTransport => nodemailer.createTransport(options);

export type SendOptions = {
  smtp: SmtpConfig;
  to: string;
  legalEmail: string;
  siteUrl: string;
  /** false : notification seule (plafond quotidien des accusés de réception atteint). */
  acknowledge?: boolean;
};

/**
 * Envoie la notification à `to` (Reply-To = le visiteur), puis l'accusé de réception au visiteur.
 * Seule la notification compte : son échec lève une ContactSendError ; celui de l'accusé est
 * signalé par `acknowledged: false`, pour que le visiteur ne renvoie pas un message déjà reçu.
 */
export async function sendContactEmails(
  data: ContactData,
  { smtp, to, legalEmail, siteUrl, acknowledge = true }: SendOptions,
  {
    createTransport = defaultTransport,
    now = () => new Date(),
  }: { createTransport?: (options: TransportOptions) => MailTransport; now?: () => Date } = {},
): Promise<{ acknowledged: boolean }> {
  const transport = createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: { user: smtp.user, pass: smtp.pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  // Objet adresse : Nodemailer met lui-même le nom entre guillemets si besoin.
  const from: MailAddress = { name: smtp.from.name, address: smtp.from.address };
  const visitor: MailAddress = { name: data.name.replace(/\s+/g, ' ').trim(), address: data.mail };
  try {
    try {
      await transport.sendMail({ from, to, replyTo: visitor, ...renderNotification(data, now()) });
    } catch (error) {
      throw new ContactSendError(error);
    }
    if (!acknowledge) return { acknowledged: false };
    try {
      await transport.sendMail({ from, to: visitor, ...renderAcknowledgment(data, { legalEmail, siteUrl }) });
      return { acknowledged: true };
    } catch {
      return { acknowledged: false };
    }
  } finally {
    transport.close?.();
  }
}
