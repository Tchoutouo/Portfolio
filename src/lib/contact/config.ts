// Configuration de l'envoi des messages, lue à l'exécution (les secrets ne passent jamais au build).
import { profile } from '@content/profile';

/**
 * Clé de site Turnstile : publique, lue au build. La propriété est écrite en toutes lettres
 * pour que Next.js la remplace par sa valeur dans le code envoyé au navigateur.
 */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

/** Expéditeur des deux e-mails : le nom affiché et l'adresse. */
export type SmtpSender = { name: string; address: string };

export type SmtpConfig = { host: string; port: number; secure: boolean; user: string; pass: string; from: SmtpSender };

export type ContactConfig = {
  /** null : SMTP non configuré, l'API répond 503 et le formulaire propose d'écrire directement. */
  smtp: SmtpConfig | null;
  /** Destinataire de la notification. */
  to: string;
  /** null : pas de widget ni de vérification (les deux clés sont nécessaires). */
  turnstile: { siteKey: string; secret: string } | null;
};

type Env = Record<string, string | undefined>;

const value = (env: Env, key: string) => env[key]?.trim() || '';

/**
 * SMTP_FROM : « Nom <adresse> », une adresse seule ou un nom seul. Sans nom, celui du profil ;
 * sans adresse, SMTP_USER. Avec Gmail, une adresse autre que SMTP_USER doit être un alias
 * vérifié du compte, sinon Gmail la remplace par SMTP_USER.
 */
function readSender(raw: string, user: string): SmtpSender {
  const named = raw.match(/^(.*?)\s*<\s*([^<>\s]+@[^<>\s]+)\s*>$/);
  if (named) return { name: named[1].replace(/^"(.*)"$/, '$1').trim() || profile.shortName, address: named[2] };
  if (raw.includes('@')) return { name: profile.shortName, address: raw };
  return { name: raw || profile.shortName, address: user };
}

function readPort(raw: string): number {
  const port = Number.parseInt(raw, 10);
  return Number.isInteger(port) && port > 0 && port < 65_536 ? port : 465;
}

export function readContactConfig(env: Env = process.env, siteKey: string = TURNSTILE_SITE_KEY): ContactConfig {
  const host = value(env, 'SMTP_HOST');
  const user = value(env, 'SMTP_USER');
  const pass = value(env, 'SMTP_PASS');
  const port = readPort(value(env, 'SMTP_PORT'));
  const secret = value(env, 'TURNSTILE_SECRET_KEY');
  const site = siteKey.trim();
  return {
    // Port 465 : TLS dès la connexion ; sinon (587) STARTTLS.
    smtp: host && user && pass ? { host, port, secure: port === 465, user, pass, from: readSender(value(env, 'SMTP_FROM'), user) } : null,
    to: value(env, 'CONTACT_TO') || profile.contactEmail,
    turnstile: site && secret ? { siteKey: site, secret } : null,
  };
}
