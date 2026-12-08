/**
 * Réponses de démonstration de l'assistant. Elles servent tant qu'aucune clé OpenAI n'est
 * configurée (spec § 5.6).
 *
 * Les motifs et les textes sont ceux de la base de mots-clés de la maquette (`AI_KB`,
 * Assistant.dc.html). Comme dans la maquette, la première entrée dont le motif reconnaît la
 * question donne la réponse.
 *
 * Écarts : la réponse « contact » cite l'adresse du profil au lieu de contact@yvaltt.com, qui
 * n'existe pas encore (décision d'Yvan) ; la source « Contact » mène au formulaire d'À propos,
 * l'accueil du site n'ayant pas de section #contact (son bloc de contact est #travailler).
 */
import type { Locale } from '@/i18n/routing';
import { getProfile } from '@/lib/content/resolve';
import { known } from '@/lib/content/missing';
import { localePath, projectHref, type SeoHref } from '@/lib/seo/urls';
import type { AssistantSource } from './protocol';

/** Pages et sections que l'assistant cite comme sources (`AI_SRC` de la maquette). */
export type SourceKey = 'competences' | 'services' | 'contact' | 'parcours' | 'formations' | 'pubs' | 'solvilo' | 'goo';

const SOURCES: Record<SourceKey, { fr: string; en: string; href: SeoHref; section?: string }> = {
  competences: { fr: 'Compétences', en: 'Skills', href: '/', section: 'competences' },
  services: { fr: 'Services', en: 'Services', href: '/', section: 'services' },
  contact: { fr: 'Contact', en: 'Contact', href: '/a-propos', section: 'contact' },
  parcours: { fr: 'Parcours', en: 'Career', href: '/a-propos', section: 'parcours' },
  formations: { fr: 'Formations', en: 'Education', href: '/a-propos', section: 'formations' },
  pubs: { fr: 'Publications', en: 'Publications', href: '/recherche' },
  solvilo: { fr: 'Solvilo', en: 'Solvilo', href: projectHref('solvilo') },
  goo: { fr: 'GOO AI', en: 'GOO AI', href: projectHref('goo-ai') },
};

/** Lien vers une page ou une section du site, dans la langue de la page : « /en/about#parcours ». */
export function sectionSource(key: SourceKey, locale: Locale): AssistantSource {
  const { href, section } = SOURCES[key];
  const path = localePath(locale, href);
  return { label: SOURCES[key][locale], href: section ? `${path}#${section}` : path };
}

/** Adresse publique d'Yvan : l'adresse pro quand elle existe, sinon l'adresse de contact du profil. */
export function publicEmail(locale: Locale): string {
  const profile = getProfile(locale, false);
  return known(profile.proEmail) ?? profile.contactEmail;
}

type Entry = { pattern: RegExp; source: SourceKey; fr: (email: string) => string; en: (email: string) => string };

const text = (value: string) => () => value;

const ENTRIES: readonly Entry[] = [
  {
    pattern: /comp[ée]tence|skill|techno|stack|ia\b|\bai\b|langgraph|rag/i,
    source: 'competences',
    fr: text('Yvan est ingénieur logiciel et IA. En IA : agents LangGraph, RAG, LangChain, LlamaIndex, graphes de connaissances (Neo4j, SPARQL) et machine learning. En logiciel : Laravel, Spring Boot, FastAPI, Django, React et Angular, et le mobile avec React Native, Flutter et Ionic.'),
    en: text('Yvan is a software and AI engineer. In AI: LangGraph agents, RAG, LangChain, LlamaIndex, knowledge graphs (Neo4j, SPARQL) and machine learning. In software: Laravel, Spring Boot, FastAPI, Django, React and Angular, plus mobile with React Native, Flutter and Ionic.'),
  },
  {
    pattern: /solvilo|diff[ée]rend|dispute/i,
    source: 'solvilo',
    fr: text("Solvilo est une plateforme d'aide à la résolution des différends assistée par IA. Yvan en est l'architecte, de la conception au déploiement : des microservices Spring Boot, FastAPI pour les données et l'IA, et React pour l'interface."),
    en: text('Solvilo is an AI-assisted dispute resolution platform. Yvan is its architect, from design to deployment: Spring Boot microservices, FastAPI for data and AI, and React for the interface.'),
  },
  {
    pattern: /goo|kagoo|erp|mobility/i,
    source: 'goo',
    fr: text("GOO AI est l'assistant IA de l'ERP Kagoo OS, réalisé en équipe chez Mobility Cloud. Yvan en est l'architecte : agents LangGraph, copilote SQL avec garde-fou de sécurité et RAG couplé à un graphe de connaissances."),
    en: text('GOO AI is the AI assistant of the Kagoo OS ERP, built as a team at Mobility Cloud. Yvan is its architect: LangGraph agents, a SQL copilot with a security guardrail and RAG coupled with a knowledge graph.'),
  },
  {
    pattern: /publi|article|paper|recherche|research|egc|pfia|graphrag/i,
    source: 'pubs',
    fr: text('Un article publié à PFIA 2026 (approche hybride LLM–ontologie), un deuxième accepté à EGC 2027 (GraphRAG hybride pour le cancer du sein), et un troisième en préparation, issu de son stage actuel.'),
    en: text('One paper published at PFIA 2026 (a hybrid LLM–ontology approach), a second accepted at EGC 2027 (hybrid GraphRAG for breast cancer), and a third in preparation, based on his current internship.'),
  },
  {
    pattern: /dispo|available|poste|job|recrut|hire|mission|freelance/i,
    source: 'contact',
    fr: text("Oui, Yvan est disponible immédiatement : un poste, une mission freelance, la création d'un agent IA ou une formation."),
    en: text('Yes, Yvan is available now: a role, a freelance project, building an AI agent or a training.'),
  },
  {
    pattern: /contact|mail|t[ée]l[ée]phone|phone|joindre|reach|linkedin/i,
    source: 'contact',
    fr: (email) => `Le plus simple est le formulaire de contact en bas de page, ou l'adresse ${email}. Yvan répond depuis Hanoï (UTC+7).`,
    en: (email) => `The easiest way is the contact form at the bottom of the page, or ${email}. Yvan replies from Hanoi (UTC+7).`,
  },
  {
    pattern: /formation|training|cours|course|enseign|teach/i,
    source: 'services',
    fr: text("Yvan forme aux algorithmes d'IA : du machine learning classique (régression, arbres de décision, KNN, Random Forest, SVM, clustering) au deep learning, aux Transformers, à l'IA générative, au RAG et aux agents IA."),
    en: text('Yvan teaches AI algorithms: from classic machine learning (regression, decision trees, KNN, Random Forest, SVM, clustering) to deep learning, Transformers, generative AI, RAG and AI agents.'),
  },
  {
    pattern: /exp[ée]rience|ann[ée]e|year|parcours|career|background/i,
    source: 'parcours',
    fr: text("Plus de 6 ans d'expérience : développeur fullstack freelance depuis 2020, puis développeur IA chez Mobility Cloud (Kagoo). Plus de 15 projets réalisés."),
    en: text('Over 6 years of experience: freelance full-stack developer since 2020, then AI developer at Mobility Cloud (Kagoo). Over 15 projects delivered.'),
  },
  {
    pattern: /[ée]tude|dipl[ôo]me|master|degree|[ée]cole|school|education|formation acad/i,
    source: 'formations',
    fr: text("Ingénieur en génie logiciel (IAI-Cameroun), il termine un Master 2 Systèmes intelligents et multimédia à l'IFI (Hanoï), en double diplôme avec La Rochelle Université."),
    en: text("A software engineer (IAI-Cameroun), he is completing a Master's in Intelligent Systems and Multimedia at IFI (Hanoi), as a double degree with La Rochelle Université."),
  },
];

/** Réponse quand aucune entrée ne reconnaît la question (`AI_MISS`), avec le contact pour source. */
const MISS = {
  fr: "Je n'ai pas cette information dans le portfolio. Le mieux est d'écrire directement à Yvan avec le formulaire de contact.",
  en: 'I do not have that information in the portfolio. The best option is to write to Yvan directly with the contact form.',
};

export function answerFromKb(question: string, locale: Locale): { text: string; sources: AssistantSource[] } {
  const entry = ENTRIES.find(({ pattern }) => pattern.test(question));
  if (!entry) return { text: MISS[locale], sources: [sectionSource('contact', locale)] };
  return { text: entry[locale](publicEmail(locale)), sources: [sectionSource(entry.source, locale)] };
}
