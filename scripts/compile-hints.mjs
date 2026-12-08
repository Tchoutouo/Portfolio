// Indication de compilation de V8 en tête de chaque script du site (« explicit compile hints »,
// Chrome 136 et suivants) : `//# allFunctionsCalledOnLoad` demande la compilation de toutes les
// fonctions du fichier pendant son téléchargement, sur un fil secondaire. Sans elle, V8 compile
// chaque module à son premier appel, sur le fil principal : environ 25 ms de la tâche de
// démarrage de l'accueil (sans ralentissement), quatre fois plus dans la mesure de Lighthouse.
// Les scripts chargés plus tard (assistant, validation du formulaire) sont traités de même :
// compilés pendant leur téléchargement, ils restent de taille modeste.
// Lancé par `npm run build`, après `next build`. Sans effet sur un script déjà marqué.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const HINT = '//# allFunctionsCalledOnLoad\n';
const chunks = new URL('../.next/static/chunks/', import.meta.url);

let marked = 0;
for (const entry of readdirSync(chunks, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
  const file = join(entry.parentPath, entry.name);
  const code = readFileSync(file, 'utf8');
  if (code.startsWith(HINT)) continue;
  writeFileSync(file, HINT + code);
  marked++;
}
console.log(`Indication de compilation ajoutée à ${marked} script(s).`);
