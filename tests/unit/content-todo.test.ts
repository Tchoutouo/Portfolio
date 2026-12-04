import { expect, it } from 'vitest';
import { missing } from '@/lib/content/missing';
import { collectTodo, formatTodo } from '@/lib/content/todo';

it('liste les valeurs manquantes par fichier, puis le total', () => {
  const entries = collectTodo([
    { file: 'content/projects.ts', exports: { projects: [{ slug: 'bizen', fr: { role: missing('[à préciser]') } }] } },
    { file: 'content/profile.ts', exports: { profile: { name: 'Yvan' } } },
  ]);
  expect(formatTodo(entries)).toBe(
    ['content/projects.ts', '  projects.bizen.fr.role : [à préciser]', '', 'Total : 1'].join('\n'),
  );
});

it('annonce qu’il ne manque rien', () => {
  expect(formatTodo([])).toBe('Rien ne manque.');
});
