// Champs du formulaire de contact : constantes, types et lecture des erreurs, sans Zod.
// Le formulaire les importe d'emblée ; la validation (validate.ts, avec Zod) n'arrive qu'à son
// premier usage, pour ne pas alourdir le chargement des pages.
import type { Locale } from '@/i18n/routing';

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

export type ContactData = {
  name: string;
  mail: string;
  subj: ContactSubject | '';
  msg: string;
  ok: true;
  locale: Locale;
};

export type ContactResult = { ok: true; data: ContactData } | { ok: false; errors: ContactErrors };

export function isContactField(key: unknown): key is ContactField {
  return typeof key === 'string' && (CONTACT_FIELDS as readonly string[]).includes(key);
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
