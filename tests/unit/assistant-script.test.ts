import { describe, expect, it } from 'vitest';
import type { AssistantEngine } from '@/lib/assistant/engine';
import { inspect, parseArgs } from '../../scripts/assistant-index';

const KEY = 'sk-test-SECRET123';
const OPENAI_ENV = { OPENAI_API_KEY: KEY, OPENAI_MODEL: 'modele-test', OPENAI_EMBEDDING_MODEL: 'embed-test' };

/** Faux moteur : un extrait qui cite Solvilo est proche d'une question sur Solvilo. */
function fakeEngine(overrides: Partial<AssistantEngine> = {}): AssistantEngine {
  return {
    embed: async (texts) => texts.map((text) => (text.includes('Solvilo') ? [1, 0] : [0, 1])),
    answer: async function* () {},
    ...overrides,
  };
}

async function run(args: string[], env: Record<string, string | undefined>, engine = fakeEngine()) {
  const lines: string[] = [];
  const ok = await inspect({ ...parseArgs(args), env, write: (line) => lines.push(line), createEngine: () => engine });
  return { ok, output: lines.join('\n') };
}

describe('arguments du script', () => {
  it('lit la langue et la question', () => {
    expect(parseArgs(['--locale', 'en', 'Who', 'is', 'Yvan?'])).toEqual({ locale: 'en', question: 'Who is Yvan?' });
  });

  it('sans argument : français, sans question', () => {
    expect(parseArgs([])).toEqual({ locale: 'fr', question: null });
  });

  it('refuse une langue absente du site', () => {
    expect(() => parseArgs(['--locale', 'de'])).toThrow(/de/);
    expect(() => parseArgs(['--locale'])).toThrow();
  });
});

describe('inspection de l’index', () => {
  it('sans question : le nombre d’extraits par langue, puis chaque extrait (id, source, début du texte)', async () => {
    const { ok, output } = await run([], {});
    expect(ok).toBe(true);
    expect(output.split('\n')[0]).toMatch(/^Extraits : \d+ en fr, \d+ en en$/);
    expect(output).toMatch(/^ {2}intro · Accueil \(\/fr\) · Yvan Valdes Tchoutouo/m);
    expect(output).toMatch(/^ {2}project-solvilo · Solvilo \(\/fr\/projets\/solvilo\) · /m);
  });

  it('question sans les variables OpenAI : la réponse de démonstration et ses sources', async () => {
    const { ok, output } = await run(['Parle-moi', 'de', 'Solvilo'], { OPENAI_API_KEY: KEY });
    expect(ok).toBe(true);
    expect(output).toContain('Solvilo est une plateforme');
    expect(output).toContain('Solvilo (/fr/projets/solvilo)');
  });

  it('question avec les variables OpenAI : les 5 meilleurs extraits avec leur score, sans jamais la clé', async () => {
    const { ok, output } = await run(['--locale', 'en', 'Tell me about Solvilo'], OPENAI_ENV);
    expect(ok).toBe(true);
    expect(output.match(/^ {2}\d\.\d{3} · /gm)).toHaveLength(5);
    expect(output).toMatch(/^ {2}1\.000 · \S+ · .*\(\/en\//m);
    expect(output).not.toContain('SECRET123');
  });

  it('échec d’OpenAI : message masqué, la clé n’apparaît pas', async () => {
    const engine = fakeEngine({
      embed: async () => {
        throw new Error(`Incorrect API key provided: ${KEY}.`);
      },
    });
    const { ok, output } = await run(['Qui est Yvan ?'], OPENAI_ENV, engine);
    expect(ok).toBe(false);
    expect(output).toContain('OpenAI');
    expect(output).not.toContain('SECRET123');
  });
});
