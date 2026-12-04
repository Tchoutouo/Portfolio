import { z } from 'zod';
import type { Missing } from './missing';

export const missingSchema: z.ZodType<Missing> = z.object({
  kind: z.literal('missing'),
  placeholder: z.string().min(1),
});

/** Un texte connu (non vide) ou une valeur manquante. */
export const textSchema = z.union([z.string().min(1), missingSchema]);

/** Un texte, ou une phrase faite d'au moins un fragment. */
export const richTextSchema = z.union([textSchema, z.array(textSchema).min(1)]);

/** Une valeur dans chacune des deux langues du site. */
export function localized<T extends z.ZodType>(schema: T) {
  return z.object({ fr: schema, en: schema });
}
