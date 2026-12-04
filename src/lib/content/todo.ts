import { collectMissing } from './missing';

export type TodoEntry = { file: string; path: string; placeholder: string };
export type ContentModule = { file: string; exports: Record<string, unknown> };

/** Les valeurs manquantes de chaque module de contenu, dans l'ordre des fichiers. */
export function collectTodo(modules: ContentModule[]): TodoEntry[] {
  return modules.flatMap(({ file, exports }) =>
    Object.entries(exports).flatMap(([name, value]) =>
      collectMissing(value, name).map((entry) => ({ file, ...entry })),
    ),
  );
}

/** La liste de travail d'Yvan : fichier, puis chemin (avec la langue) et emplacement. */
export function formatTodo(entries: TodoEntry[]): string {
  if (entries.length === 0) return 'Rien ne manque.';
  const lines: string[] = [];
  let current = '';
  for (const entry of entries) {
    if (entry.file !== current) {
      if (current) lines.push('');
      lines.push(entry.file);
      current = entry.file;
    }
    lines.push(`  ${entry.path} : ${entry.placeholder}`);
  }
  lines.push('', `Total : ${entries.length}`);
  return lines.join('\n');
}
