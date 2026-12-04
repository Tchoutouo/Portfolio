// Services, extraits de Home.dc.html (section #services).
import type { Service } from '@/lib/content/schemas';

export const services: Service[] = [
  {
    id: 'code',
    icon: 'sv-code',
    logos: [
      { label: 'Laravel', icon: 'laravel' },
      { label: 'Spring Boot', icon: 'springboot' },
      { label: 'Angular', icon: 'angular' },
      { label: 'React', icon: 'react' },
      { label: 'Flutter', icon: 'flutter' },
      { label: 'Docker', icon: 'docker' },
    ],
    fr: {
      title: 'Développement logiciel',
      text: "Applications web et mobiles, SaaS et ERP : de l'architecture à la mise en production.",
      items: [
        'Web : Laravel, Spring Boot, Django, Angular, React',
        'Mobile : React Native, Flutter, Ionic',
        'Architecture microservices, CI/CD et déploiement',
      ],
      proof: 'Solvilo, Kagoo OS, BailleurNet',
    },
    en: {
      title: 'Software development',
      text: 'Web and mobile applications, SaaS and ERP: from architecture to production.',
      items: [
        'Web: Laravel, Spring Boot, Django, Angular, React',
        'Mobile: React Native, Flutter, Ionic',
        'Microservices architecture, CI/CD and deployment',
      ],
      proof: 'Solvilo, Kagoo OS, BailleurNet',
    },
  },
  {
    id: 'ai',
    icon: 'sv-ai',
    logos: [
      { label: 'OpenAI API', icon: 'openai' },
      { label: 'LangChain', icon: 'langchain' },
      { label: 'LlamaIndex', monogram: 'LI' },
      { label: 'TensorFlow', icon: 'tensorflow' },
      { label: 'Pandas', icon: 'pandas' },
    ],
    fr: {
      title: "Intégration d'IA",
      text: "Ajouter de l'IA utile à un produit existant : recherche augmentée, copilotes, analyse de documents et de données.",
      items: [
        'RAG et recherche sémantique',
        'Copilotes et assistants métier',
        'Machine learning et analyse de données',
      ],
      proof: 'Solvilo, KG-Builder, SmartEventAI',
    },
    en: {
      title: 'AI integration',
      text: 'Adding useful AI to an existing product: augmented search, copilots, document and data analysis.',
      items: [
        'RAG and semantic search',
        'Copilots and business assistants',
        'Machine learning and data analysis',
      ],
      proof: 'Solvilo, KG-Builder, SmartEventAI',
    },
  },
  {
    id: 'agent',
    icon: 'sv-agent',
    logos: [
      { label: 'LangGraph', monogram: 'LG' },
      { label: 'LangChain', icon: 'langchain' },
      { label: 'Neo4j', icon: 'neo4j' },
      { label: 'FastAPI', icon: 'fastapi' },
    ],
    fr: {
      title: 'Agents IA',
      text: "Agents et systèmes multi-agents qui raisonnent, utilisent des outils et s'appuient sur vos données, avec des garde-fous.",
      items: [
        'Orchestration avec LangGraph',
        'Connexion à vos bases, API et graphes',
        'Garde-fous sur les actions sensibles',
      ],
      proof: 'GOO AI, Agent-DMS, Bizen',
    },
    en: {
      title: 'AI agents',
      text: 'Agents and multi-agent systems that reason, use tools and rely on your data, with guardrails.',
      items: [
        'Orchestration with LangGraph',
        'Connection to your databases, APIs and graphs',
        'Guardrails on sensitive actions',
      ],
      proof: 'GOO AI, Agent-DMS, Bizen',
    },
  },
  {
    id: 'research',
    icon: 'sv-research',
    logos: [
      { label: 'SPARQL', icon: 'semanticweb' },
      { label: 'Neo4j', icon: 'neo4j' },
      { label: 'GraphDB', monogram: 'GDB' },
      { label: 'Python', icon: 'python' },
    ],
    fr: {
      title: 'Recherche scientifique',
      text: 'Graphes de connaissances, GraphRAG, approches hybrides LLM et ontologies, IA agentique : de la question de recherche à la publication.',
      items: [
        "État de l'art et protocole expérimental",
        'Graphes de connaissances, ontologies et GraphRAG',
        'Rédaction et publication',
      ],
      proof: 'Article publié à PFIA 2026, un deuxième accepté à EGC 2027',
    },
    en: {
      title: 'Scientific research',
      text: 'Knowledge graphs, GraphRAG, hybrid LLM and ontology approaches, agentic AI: from the research question to publication.',
      items: [
        'State of the art and experimental protocol',
        'Knowledge graphs, ontologies and GraphRAG',
        'Writing and publication',
      ],
      proof: 'Paper published at PFIA 2026, a second one accepted at EGC 2027',
    },
  },
  {
    id: 'teach',
    icon: 'sv-teach',
    logos: [
      { label: 'Python', icon: 'python' },
      { label: 'TensorFlow', icon: 'tensorflow' },
      { label: 'Pandas', icon: 'pandas' },
      { label: 'LangGraph', monogram: 'LG' },
    ],
    fr: {
      title: 'Formation en IA',
      text: "Former aux algorithmes d'IA et à tout ce qui les entoure, du machine learning classique aux agents IA, avec des cas pratiques.",
      items: [
        'Machine learning : régression, arbres de décision, KNN, Random Forest, SVM, clustering',
        'Deep learning : réseaux de neurones, Transformers, IA générative',
        'RAG, agents IA, outils applicatifs et architecture de bout en bout',
      ],
    },
    en: {
      title: 'AI training',
      text: 'Teaching AI algorithms and everything around them, from classic machine learning to AI agents, with hands-on cases.',
      items: [
        'Machine learning: regression, decision trees, KNN, Random Forest, SVM, clustering',
        'Deep learning: neural networks, Transformers, generative AI',
        'RAG, AI agents, application tools and end-to-end architecture',
      ],
    },
  },
];
