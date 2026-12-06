// Inspection de l'index de l'assistant : les extraits tirés du site et, pour une question, ce que
// la recherche en retient.
//
// Usage :
//   npm run assistant:index                                  extraits en français
//   npm run assistant:index -- --locale en                   extraits en anglais
//   npm run assistant:index -- "Parle-moi de Solvilo"        recherche (ou réponse de démonstration)
//
// Les variables viennent de l'environnement et de .env.local s'il existe. La clé n'est jamais
// affichée, pas même dans un message d'erreur d'OpenAI.
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { routing, type Locale } from '@/i18n/routing';
import { buildChunks } from '@/lib/assistant/chunks';
import { readAssistantConfig, type AssistantConfig } from '@/lib/assistant/config';
import type { AssistantEngine } from '@/lib/assistant/engine';
import { answerFromKb } from '@/lib/assistant/kb';
import { createOpenAiEngine } from '@/lib/assistant/openai';
import type { AssistantSource } from '@/lib/assistant/protocol';
import { topK } from '@/lib/assistant/search';

const PREVIEW = 80;
const TOP = 5;

export type ScriptArgs = { locale: Locale; question: string | null };

export function parseArgs(argv: string[]): ScriptArgs {
  let locale: Locale = routing.defaultLocale;
  const words: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg !== '--locale') {
      words.push(arg);
      continue;
    }
    const value = argv[index + 1];
    if (!routing.locales.some((code) => code === value)) {
      throw new Error(`--locale ${value ?? ''} : langue inconnue (attendu : ${routing.locales.join(', ')}).`);
    }
    locale = value as Locale;
    index += 1;
  }
  const question = words.join(' ').trim();
  return { locale, question: question || null };
}

export type InspectOptions = ScriptArgs & {
  env: Record<string, string | undefined>;
  write: (line: string) => void;
  createEngine?: (config: NonNullable<AssistantConfig['openai']>) => AssistantEngine;
};

const preview = (text: string) => {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > PREVIEW ? `${flat.slice(0, PREVIEW)}…` : flat;
};
const source = ({ label, href }: AssistantSource) => `${label} (${href})`;

/** Message d'erreur sans la clé : OpenAI en recopie une partie quand il la refuse. */
function redact(error: unknown, key: string): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.split(key).join('[clé masquée]').replace(/sk-[\w*.-]+/g, '[clé masquée]');
}

/** Écrit le rapport ; renvoie false si l'appel à OpenAI échoue. */
export async function inspect({ locale, question, env, write, createEngine = createOpenAiEngine }: InspectOptions): Promise<boolean> {
  const chunks = buildChunks(locale);
  write(`Extraits : ${routing.locales.map((code) => `${code === locale ? chunks.length : buildChunks(code).length} en ${code}`).join(', ')}`);

  if (question === null) {
    write('');
    write(`Extraits en ${locale} (identifiant · source · début du texte) :`);
    for (const chunk of chunks) write(`  ${chunk.id} · ${source(chunk.source)} · ${preview(chunk.text)}`);
    return true;
  }

  write('');
  write(`Question (${locale}) : ${question}`);
  const config = readAssistantConfig(env);
  if (!config.openai) {
    const answer = answerFromKb(question, locale);
    write('Mode démonstration (OPENAI_API_KEY, OPENAI_MODEL ou OPENAI_EMBEDDING_MODEL manque) :');
    write(answer.text);
    write(`Sources : ${answer.sources.map(source).join(', ')}`);
    return true;
  }

  try {
    const engine = createEngine(config.openai);
    const vectors = await engine.embed(chunks.map(({ text }) => text));
    const [query] = await engine.embed([question]);
    if (vectors.length !== chunks.length || !query) throw new Error('OpenAI : nombre de vecteurs inattendu.');
    write(`${TOP} meilleurs extraits (modèle d'embeddings : ${config.openai.embeddingModel}) :`);
    const items = chunks.map((chunk, index) => ({ vector: vectors[index], item: chunk }));
    for (const { item, score } of topK(query, items, TOP)) {
      write(`  ${score.toFixed(3)} · ${item.id} · ${source(item.source)} · ${preview(item.text)}`);
    }
    return true;
  } catch (error) {
    write(`Échec de l'appel à OpenAI : ${redact(error, config.openai.apiKey)}`);
    return false;
  }
}

async function main() {
  // La clé locale vient de .env.local (ignoré par git), jamais de la ligne de commande.
  if (existsSync('.env.local')) process.loadEnvFile('.env.local');
  const ok = await inspect({ ...parseArgs(process.argv.slice(2)), env: process.env, write: (line) => console.log(line) });
  if (!ok) process.exitCode = 1;
}

// Lancé directement (npm run assistant:index), pas importé par les tests.
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
