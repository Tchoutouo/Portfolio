// Règles du formulaire de contact, partagées entre le navigateur et POST /api/contact.
import { z } from '@/lib/zod';
import { routing } from '@/i18n/routing';
import { CONTACT_ERROR_KEYS, CONTACT_LIMITS, CONTACT_SUBJECTS, isContactField, type ContactErrors, type ContactResult } from './fields';

export * from './fields';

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
