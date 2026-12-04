// Liste de travail d'Yvan : tout ce qui manque encore dans les contenus (fichier, chemin,
// langue). Usage : npm run content:todo
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { collectTodo, formatTodo, type ContentModule } from '../src/lib/content/todo';

async function main() {
  const dir = join(process.cwd(), 'content');
  const files = existsSync(dir)
    ? readdirSync(dir)
        .filter((file) => file.endsWith('.ts') && file !== 'index.ts')
        .sort()
    : [];
  const modules: ContentModule[] = [];
  for (const file of files) {
    const exports = (await import(pathToFileURL(join(dir, file)).href)) as Record<string, unknown>;
    modules.push({ file: `content/${file}`, exports });
  }
  console.log(formatTodo(collectTodo(modules)));
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
