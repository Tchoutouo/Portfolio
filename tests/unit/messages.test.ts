import { expect, it } from 'vitest';
import { createTranslator } from 'next-intl';
import en from '../../messages/en.json';
import fr from '../../messages/fr.json';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out.set(path, value);
    else for (const [k, v] of flatten(value, path)) out.set(k, v);
  }
  return out;
}

const frKeys = flatten(fr as Tree);
const enKeys = flatten(en as Tree);

it('le français et l’anglais ont exactement les mêmes clés', () => {
  expect([...enKeys.keys()].sort()).toEqual([...frKeys.keys()].sort());
});

it('aucun texte d’interface n’est vide', () => {
  const empty = [...frKeys, ...enKeys].filter(([, v]) => v.trim() === '').map(([k]) => k);
  expect(empty).toEqual([]);
});

const placeholderPattern = /\[[^\]]+\]/;

it('un emplacement « [..] » ne vit que sous placeholders (affiché seulement en développement)', () => {
  const leaks = [...frKeys, ...enKeys]
    .filter(([key, value]) => placeholderPattern.test(value) && !key.startsWith('placeholders.'))
    .map(([key]) => key);
  expect(leaks).toEqual([]);
});

/**
 * Noms des arguments ICU d'un message : {name}, {count, plural, …}. Le corps d'une branche du
 * pluriel ({count, plural, one {an} other {ans}}) n'est pas un argument, même réduit à un mot.
 */
const argsOf = (message: string) =>
  [...message.matchAll(/(?<!(?:\b(?:zero|one|two|few|many|other)|=\d+)\s*)\{\s*(\w+)\s*[,}]/g)].map((m) => m[1]).sort();

it('les messages ICU ont les mêmes arguments en français et en anglais', () => {
  const diff = [...frKeys].filter(([key, value]) => argsOf(value).join() !== argsOf(enKeys.get(key) ?? '').join());
  expect(diff.map(([key]) => key)).toEqual([]);
});

/** Balises de texte riche d'un message : <mail>…</mail>. */
const tagsOf = (message: string) => [...message.matchAll(/<(\w+)>/g)].map((m) => m[1]).sort();

it('les balises de texte riche sont les mêmes en français et en anglais', () => {
  const diff = [...frKeys].filter(([key, value]) => tagsOf(value).join() !== tagsOf(enKeys.get(key) ?? '').join());
  expect(diff.map(([key]) => key)).toEqual([]);
});

it('chaque message se formate sans erreur dans les deux langues', () => {
  const errors: string[] = [];
  for (const [locale, messages, keys] of [['fr', fr, frKeys], ['en', en, enKeys]] as const) {
    // Clés parcourues dynamiquement : la signature typée de next-intl n'a pas d'intérêt ici.
    const t = createTranslator({ locale, messages, onError: (error) => errors.push(`${locale} : ${error.message}`) }) as unknown as {
      (key: string, values: Record<string, number>): string;
      markup: (key: string, values: Record<string, number | ((chunks: string) => string)>) => string;
    };
    for (const [key, value] of keys) {
      const args = Object.fromEntries(argsOf(value).map((name) => [name, 2]));
      const tags = tagsOf(value);
      if (tags.length === 0) t(key, args);
      else t.markup(key, { ...args, ...Object.fromEntries(tags.map((tag) => [tag, (chunks: string) => chunks])) });
    }
  }
  expect(errors).toEqual([]);
});
