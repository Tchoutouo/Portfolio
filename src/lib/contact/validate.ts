// Règles du formulaire de contact, partagées entre le navigateur et POST /api/contact.
import { z } from '@/lib/zod';
import { routing, type Locale } from '@/i18n/routing';

export const CONTACT_SUBJECTS = ['poste', 'dev', 'ia', 'recherche', 'formation', 'autre'] as const;
export type ContactSubject = (typeof CONTACT_SUBJECTS)[number];

/** Longueurs maximales ; le navigateur les impose déjà par `maxLength` sur les champs. */
export const CONTACT_LIMITS = { name: 120, mail: 254, msgMin: 10, msg: 500 } as const;

export type ContactField = 'name' | 'mail' | 'msg' | 'ok';
/** Clé du message d'erreur, dans l'espace de noms `contact`. */
export type ContactErrorKey = 'errName' | 'errMail' | 'errMsg' | 'errOk';
export type ContactErrors = Partial<Record<ContactField, ContactErrorKey>>;

export const CONTACT_FIELDS: readonly ContactField[] = ['name', 'mail', 'msg', 'ok'];
export const CONTACT_ERROR_KEYS: Record<ContactField, ContactErrorKey> = {
  name: 'errName',
  mail: 'errMail',
  msg: 'errMsg',
  ok: 'errOk',
};

// Ni espace ni @, ni caractère qui a un sens dans un en-tête d'e-mail (liste d'adresses,
// nom affiché, commentaire) : l'adresse sert telle quelle de destinataire et de Reply-To.
const ADDRESS_CHAR = String.raw`[^\s@<>()[\]\\,;:"]`;
const EMAIL = new RegExp(`^${ADDRESS_CHAR}+@${ADDRESS_CHAR}+\\.${ADDRESS_CHAR}+$`);

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(CONTACT_LIMITS.name),
  // abort : une adresse trop longue n'essaie pas le motif (retour arrière quadratique).
  mail: z.string().trim().max(CONTACT_LIMITS.mail, { abort: true }).regex(EMAIL),
  // Sujet inconnu (requête forgée) : ignoré plutôt que signalé, la liste n'a pas de message d'erreur.
  subj: z.enum([...CONTACT_SUBJECTS, '']).catch(''),
  msg: z.string().trim().min(CONTACT_LIMITS.msgMin).max(CONTACT_LIMITS.msg),
  ok: z.literal(true),
  /** Langue de la page : celle de l'accusé de réception envoyé au visiteur. */
  locale: z.enum(routing.locales).catch(routing.defaultLocale),
});

export type ContactData = {
  name: string;
  mail: string;
  subj: ContactSubject | '';
  msg: string;
  ok: true;
  locale: Locale;
};

export type ContactResult = { ok: true; data: ContactData } | { ok: false; errors: ContactErrors };

function isContactField(key: unknown): key is ContactField {
  return typeof key === 'string' && (CONTACT_FIELDS as readonly string[]).includes(key);
}

export function validateContact(input: unknown): ContactResult {
  const source = typeof input === 'object' && input !== null ? input : {};
  const parsed = contactSchema.safeParse(source);
  if (parsed.success) return { ok: true, data: parsed.data };
  const errors: ContactErrors = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0];
    if (isContactField(field)) errors[field] = CONTACT_ERROR_KEYS[field];
  }
  return { ok: false, errors };
}

/**
 * Erreurs renvoyées par le serveur (400) : ne garde que les champs connus, avec leur
 * message à eux, quoi que la réponse contienne.
 */
export function readContactErrors(value: unknown): ContactErrors {
  const errors: ContactErrors = {};
  if (typeof value !== 'object' || value === null) return errors;
  for (const key of Object.keys(value)) {
    if (isContactField(key)) errors[key] = CONTACT_ERROR_KEYS[key];
  }
  return errors;
}
