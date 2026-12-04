// Études de cas complètes, extraites des maquettes CaseStudy*.dc.html (objet `cs`).
import type { CaseStudy } from '@/lib/content/schemas';
import { missing } from '@/lib/content/missing';

export const caseStudies: CaseStudy[] = [
  {
    slug: 'kg-builder',
    next: 'goo-ai',
    links: [{ kind: 'code', href: 'https://github.com/Tchoutouo/KG-Builder' }],
    fr: {
      kind: 'IA · graphes de connaissances',
      lede: "Transformer du texte en graphe de connaissances avec un pipeline hybride NLP et LLM, puis mesurer quel modèle s'en sort le mieux.",
      archNote: 'Pipeline hybride : les deux analyses alimentent la même étape de fusion.',
      metric: '93,4 %',
      metricLabel: 'de F1 au meilleur score',
      context: missing('[Le corpus de départ, son volume, et pourquoi une extraction manuelle ne suffisait pas.]'),
      problem: missing("[Les limites observées des approches existantes et l'objectif visé.]"),
      results: missing("Les scores de chaque modèle et le jeu d'évaluation restent à renseigner."),
      learn: missing('[Deux ou trois enseignements concrets, et la suite envisagée.]'),
      facts: [
        { label: 'Rôle', value: missing('[à préciser]'), emphasis: false },
        { label: 'Cadre et période', value: missing('[à préciser]'), emphasis: false },
        {
          label: 'Modèles comparés',
          value: 'Mistral-large, Mixtral-8x7B, Llama-3.1-8B',
          emphasis: false,
        },
        { label: 'Meilleur résultat', value: '93,4 % de F1', emphasis: true },
      ],
      arch: [
        [{ label: 'Corpus', sub: 'Textes sources', tone: 'plain' }],
        [
          { label: 'Analyse NLP', sub: 'Repérage des entités', tone: 'data' },
          { label: 'Extraction LLM', sub: 'Mistral · Mixtral · Llama', tone: 'ai' },
        ],
        [{ label: 'Fusion et validation', sub: missing('[à préciser]'), tone: 'app' }],
        [{ label: 'Graphe de connaissances', sub: 'Triplets évalués', tone: 'data' }],
      ],
      steps: [
        {
          title: 'Préparation du corpus',
          text: missing('[Sources et nettoyage à préciser.]'),
          tone: 'plain',
        },
        {
          title: 'Analyse NLP',
          text: 'Traitement linguistique classique pour repérer les éléments du texte.',
          tone: 'data',
        },
        {
          title: 'Extraction par LLM',
          text: 'Trois modèles testés : Mistral-large, Mixtral-8x7B et Llama-3.1-8B.',
          tone: 'ai',
        },
        {
          title: 'Fusion et validation',
          text: missing('[Méthode de combinaison des deux approches à préciser.]'),
          tone: 'app',
        },
        {
          title: 'Graphe de connaissances',
          text: 'Le graphe obtenu est évalué ; meilleur F1 de 93,4 %.',
          tone: 'plain',
        },
      ],
      table: {
        caption: "F1 sur l'extraction de triplets, par modèle",
        rows: [
          { model: 'Mistral-large', value: missing('[à renseigner]') },
          { model: 'Mixtral-8x7B', value: missing('[à renseigner]') },
          { model: 'Llama-3.1-8B', value: missing('[à renseigner]') },
        ],
      },
    },
    en: {
      kind: 'AI · knowledge graphs',
      lede: 'Turning text into a knowledge graph with a hybrid NLP and LLM pipeline, then measuring which model performs best.',
      archNote: 'Hybrid pipeline: both analyses feed the same merge step.',
      metric: '93.4%',
      metricLabel: 'best F1 score',
      context: missing('[The source corpus, its size, and why manual extraction was not enough.]'),
      problem: missing('[The limits observed in existing approaches and the goal.]'),
      results: missing('The per-model scores and the evaluation set are still to be added.'),
      learn: missing('[Two or three concrete lessons, and what comes next.]'),
      facts: [
        { label: 'Role', value: missing('[to be confirmed]'), emphasis: false },
        { label: 'Setting and period', value: missing('[to be confirmed]'), emphasis: false },
        {
          label: 'Models compared',
          value: 'Mistral-large, Mixtral-8x7B, Llama-3.1-8B',
          emphasis: false,
        },
        { label: 'Best result', value: '93.4% F1', emphasis: true },
      ],
      arch: [
        [{ label: 'Corpus', sub: 'Source texts', tone: 'plain' }],
        [
          { label: 'NLP analysis', sub: 'Entity detection', tone: 'data' },
          { label: 'LLM extraction', sub: 'Mistral · Mixtral · Llama', tone: 'ai' },
        ],
        [{ label: 'Merge and validation', sub: missing('[to be confirmed]'), tone: 'app' }],
        [{ label: 'Knowledge graph', sub: 'Evaluated triples', tone: 'data' }],
      ],
      steps: [
        {
          title: 'Corpus preparation',
          text: missing('[Sources and cleaning to be confirmed.]'),
          tone: 'plain',
        },
        {
          title: 'NLP analysis',
          text: 'Classic linguistic processing to detect the elements of the text.',
          tone: 'data',
        },
        {
          title: 'LLM extraction',
          text: 'Three models tested: Mistral-large, Mixtral-8x7B and Llama-3.1-8B.',
          tone: 'ai',
        },
        {
          title: 'Merge and validation',
          text: missing('[How the two approaches are combined, to be confirmed.]'),
          tone: 'app',
        },
        {
          title: 'Knowledge graph',
          text: 'The resulting graph is evaluated; best F1 of 93.4%.',
          tone: 'plain',
        },
      ],
      table: {
        caption: 'F1 on triple extraction, by model',
        rows: [
          { model: 'Mistral-large', value: missing('[to add]') },
          { model: 'Mixtral-8x7B', value: missing('[to add]') },
          { model: 'Llama-3.1-8B', value: missing('[to add]') },
        ],
      },
    },
  },
  {
    slug: 'goo-ai',
    next: 'solvilo',
    links: [],
    fr: {
      kind: "Assistant IA de l'ERP Kagoo · Mobility Cloud",
      lede: "Un assistant IA intégré à Kagoo OS : des agents qui interrogent les données de l'ERP en langage naturel, avec un copilote SQL sous garde-fou et un RAG couplé à un graphe de connaissances.",
      archNote: ["Vue d'ensemble des composants.", missing('[Flux détaillés entre composants à préciser.]')],
      metric: 'SQL',
      metricLabel: 'copilote avec garde-fou de sécurité',
      context: missing('[Le besoin des utilisateurs de Kagoo OS et ce qui a motivé un assistant IA.]'),
      problem: missing('[Les contraintes : sécurité des données de chaque client, fiabilité des requêtes, coûts.]'),
      results: missing('[Indicateurs à préciser : adoption, temps gagné, qualité des réponses.]'),
      learn: missing('[Deux ou trois enseignements concrets, et la suite envisagée.]'),
      facts: [
        {
          label: 'Rôle',
          value: 'Architecte, de la stratégie à la mise en production',
          emphasis: false,
        },
        { label: 'Cadre', value: 'Mobility Cloud (Kagoo), travail en équipe', emphasis: false },
        { label: 'Période', value: missing('[à préciser]'), emphasis: false },
        {
          label: 'Stack',
          value: 'Python, FastAPI, LangGraph, LangChain, OpenAI, Neo4j, pgvector, Docker',
          emphasis: false,
        },
        { label: 'Point clé', value: 'Copilote SQL avec garde-fou de sécurité', emphasis: true },
      ],
      arch: [
        [{ label: 'Kagoo OS', sub: 'ERP multi-tenant', tone: 'app' }],
        [{ label: 'API GOO AI', sub: 'FastAPI', tone: 'plain' }],
        [{ label: 'Agents', sub: 'Orchestration LangGraph', tone: 'ai' }],
        [
          { label: 'Copilote SQL', sub: 'Garde-fou de sécurité', tone: 'data' },
          { label: 'RAG', sub: 'pgvector', tone: 'data' },
          { label: 'Graphe de connaissances', sub: 'Neo4j', tone: 'data' },
        ],
        [{ label: 'Modèle de langage', sub: 'OpenAI', tone: 'ai' }],
      ],
      steps: [
        {
          title: "Cadrage avec l'équipe",
          text: missing("[Cas d'usage prioritaires à préciser.]"),
          tone: 'plain',
        },
        {
          title: 'Agents LangGraph',
          text: "Orchestration des étapes et choix de l'outil adapté à chaque question.",
          tone: 'ai',
        },
        {
          title: 'Copilote SQL',
          text: "Génération de requêtes sur les données de l'ERP, encadrée par un garde-fou de sécurité.",
          tone: 'data',
        },
        {
          title: 'RAG et graphe',
          text: 'Recherche dans les documents (pgvector) et dans les relations (Neo4j).',
          tone: 'data',
        },
        {
          title: 'Mise en production',
          text: ['Services conteneurisés avec Docker.', missing('[Détails à préciser.]')],
          tone: 'plain',
        },
      ],
    },
    en: {
      kind: 'AI assistant for the Kagoo ERP · Mobility Cloud',
      lede: 'An AI assistant built into Kagoo OS: agents that query the ERP data in natural language, with a guarded SQL copilot and RAG coupled with a knowledge graph.',
      archNote: ['Component overview.', missing('[Detailed flows between components to be confirmed.]')],
      metric: 'SQL',
      metricLabel: 'copilot with a security guardrail',
      context: missing('[What Kagoo OS users needed and what motivated an AI assistant.]'),
      problem: missing("[The constraints: security of each customer's data, query reliability, costs.]"),
      results: missing('[Metrics to be confirmed: adoption, time saved, answer quality.]'),
      learn: missing('[Two or three concrete lessons, and what comes next.]'),
      facts: [
        { label: 'Role', value: 'Architect, from strategy to production', emphasis: false },
        { label: 'Setting', value: 'Mobility Cloud (Kagoo), team work', emphasis: false },
        { label: 'Period', value: missing('[to be confirmed]'), emphasis: false },
        {
          label: 'Stack',
          value: 'Python, FastAPI, LangGraph, LangChain, OpenAI, Neo4j, pgvector, Docker',
          emphasis: false,
        },
        { label: 'Key point', value: 'SQL copilot with a security guardrail', emphasis: true },
      ],
      arch: [
        [{ label: 'Kagoo OS', sub: 'Multi-tenant ERP', tone: 'app' }],
        [{ label: 'GOO AI API', sub: 'FastAPI', tone: 'plain' }],
        [{ label: 'Agents', sub: 'LangGraph orchestration', tone: 'ai' }],
        [
          { label: 'SQL copilot', sub: 'Security guardrail', tone: 'data' },
          { label: 'RAG', sub: 'pgvector', tone: 'data' },
          { label: 'Knowledge graph', sub: 'Neo4j', tone: 'data' },
        ],
        [{ label: 'Language model', sub: 'OpenAI', tone: 'ai' }],
      ],
      steps: [
        {
          title: 'Scoping with the team',
          text: missing('[Priority use cases to be confirmed.]'),
          tone: 'plain',
        },
        {
          title: 'LangGraph agents',
          text: 'Orchestrating the steps and picking the right tool for each question.',
          tone: 'ai',
        },
        {
          title: 'SQL copilot',
          text: 'Query generation over the ERP data, framed by a security guardrail.',
          tone: 'data',
        },
        {
          title: 'RAG and graph',
          text: 'Search across documents (pgvector) and relations (Neo4j).',
          tone: 'data',
        },
        {
          title: 'Going live',
          text: ['Services containerised with Docker.', missing('[Details to be confirmed.]')],
          tone: 'plain',
        },
      ],
    },
  },
  {
    slug: 'solvilo',
    next: 'kg-builder',
    links: [{ kind: 'site', href: 'https://solvilo.ai' }],
    fr: {
      kind: 'IA · résolution des différends',
      lede: "Une plateforme qui aide à résoudre les différends à l'amiable : elle structure les faits, les preuves et le droit applicable, puis propose un accord que les parties révisent et signent.",
      archNote: ['Architecture en microservices.', missing('[Échanges entre services à détailler.]')],
      metric: '8',
      metricLabel: 'modules en ligne, en 4 langues',
      context: missing('[Le besoin : qui utilise Solvilo et pourquoi un accord amiable assisté par IA.]'),
      problem: missing('[Les contraintes : confidentialité des dossiers, fiabilité juridique, plusieurs langues.]'),
      results: missing("[Indicateurs d'usage à préciser.]"),
      learn: missing('[Deux ou trois enseignements concrets, et la suite envisagée.]'),
      facts: [
        { label: 'Rôle', value: 'Architecte, de la conception au déploiement', emphasis: false },
        { label: 'Architecture', value: 'Microservices', emphasis: false },
        { label: 'Stack', value: 'Spring Boot, FastAPI, React, LLM, OCR', emphasis: false },
        { label: 'Langues', value: 'FR · EN · ES · AR', emphasis: false },
        {
          label: 'Point clé',
          value: "8 modules, de l'indexation du dossier au protocole d'accord",
          emphasis: true,
        },
      ],
      arch: [
        [{ label: 'Interface', sub: 'React', tone: 'app' }],
        [
          { label: 'Services métier', sub: 'Spring Boot', tone: 'plain' },
          { label: 'Données et IA', sub: 'FastAPI', tone: 'ai' },
        ],
        [
          { label: 'LLM', sub: "Proposition d'accord", tone: 'ai' },
          { label: 'OCR', sub: 'Indexation des pièces', tone: 'data' },
        ],
      ],
      steps: [
        { title: 'Analyse du besoin', text: missing('[À préciser.]'), tone: 'plain' },
        {
          title: 'Architecture microservices',
          text: "Spring Boot pour le métier, FastAPI pour le traitement des données et l'IA, React pour l'interface.",
          tone: 'app',
        },
        {
          title: 'Indexation du dossier',
          text: 'OCR des pièces, puis structuration des faits et des preuves.',
          tone: 'data',
        },
        {
          title: "Proposition d'accord",
          text: 'Rédaction assistée par LLM, révisée puis signée par les parties.',
          tone: 'ai',
        },
        {
          title: 'Déploiement',
          text: ['Mise en ligne de la plateforme.', missing('[Infrastructure à préciser.]')],
          tone: 'plain',
        },
      ],
    },
    en: {
      kind: 'AI · dispute resolution',
      lede: 'A platform that helps settle disputes amicably: it structures the facts, the evidence and the applicable law, then proposes an agreement that the parties review and sign.',
      archNote: ['Microservices architecture.', missing('[Inter-service exchanges to be detailed.]')],
      metric: '8',
      metricLabel: 'modules live, in 4 languages',
      context: missing('[The need: who uses Solvilo and why an AI-assisted amicable agreement.]'),
      problem: missing('[The constraints: case confidentiality, legal reliability, several languages.]'),
      results: missing('[Usage metrics to be confirmed.]'),
      learn: missing('[Two or three concrete lessons, and what comes next.]'),
      facts: [
        { label: 'Role', value: 'Architect, from design to deployment', emphasis: false },
        { label: 'Architecture', value: 'Microservices', emphasis: false },
        { label: 'Stack', value: 'Spring Boot, FastAPI, React, LLM, OCR', emphasis: false },
        { label: 'Languages', value: 'FR · EN · ES · AR', emphasis: false },
        {
          label: 'Key point',
          value: '8 modules, from case indexing to the settlement agreement',
          emphasis: true,
        },
      ],
      arch: [
        [{ label: 'Interface', sub: 'React', tone: 'app' }],
        [
          { label: 'Business services', sub: 'Spring Boot', tone: 'plain' },
          { label: 'Data and AI', sub: 'FastAPI', tone: 'ai' },
        ],
        [
          { label: 'LLM', sub: 'Agreement proposal', tone: 'ai' },
          { label: 'OCR', sub: 'Document indexing', tone: 'data' },
        ],
      ],
      steps: [
        { title: 'Needs analysis', text: missing('[To be confirmed.]'), tone: 'plain' },
        {
          title: 'Microservices architecture',
          text: 'Spring Boot for the business logic, FastAPI for data processing and AI, React for the interface.',
          tone: 'app',
        },
        {
          title: 'Case indexing',
          text: 'OCR of the documents, then structuring of facts and evidence.',
          tone: 'data',
        },
        {
          title: 'Agreement proposal',
          text: 'LLM-assisted drafting, reviewed then signed by the parties.',
          tone: 'ai',
        },
        {
          title: 'Deployment',
          text: ['Platform launch.', missing('[Infrastructure to be confirmed.]')],
          tone: 'plain',
        },
      ],
    },
  },
];
