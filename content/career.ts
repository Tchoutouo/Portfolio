// Parcours (recherche à gauche, expériences à droite) et formations, extraits de Contact.dc.html.
// Les lignes du parcours associent research[i] et experience[i], comme dans la maquette.
import type { Education, TimelineEntry } from '@/lib/content/schemas';
import { missing } from '@/lib/content/missing';

export const research: TimelineEntry[] = [
  {
    id: 'troisieme-article',
    fr: {
      date: 'Fin 2026 · prévu',
      title: 'Troisième article',
      org: 'En préparation',
      text: 'Issu de mon sujet de stage, sur lequel je travaille actuellement.',
      tags: [],
    },
    en: {
      date: 'Late 2026 · planned',
      title: 'Third paper',
      org: 'In preparation',
      text: 'Based on my internship topic, which I am currently working on.',
      tags: [],
    },
  },
  {
    id: 'article-accepte',
    fr: {
      date: '2027 · accepté',
      title: 'Article accepté',
      org: 'EGC 2027 · Extraction et Gestion des Connaissances',
      text: '« GraphRAG Hybride pour le Cancer du Sein : Clustering par Distance de Gower, Routage par Médoïde et Association avec la Survie ». Publication à venir.',
      tags: ['GraphRAG', 'Clustering', 'Analyse de survie'],
    },
    en: {
      date: '2027 · accepted',
      title: 'Accepted paper',
      org: 'EGC 2027 · Knowledge Extraction and Management',
      text: '“GraphRAG Hybride pour le Cancer du Sein : Clustering par Distance de Gower, Routage par Médoïde et Association avec la Survie” (in French): hybrid GraphRAG for breast cancer, with Gower-distance clustering, medoid routing and survival association. Publication forthcoming.',
      tags: ['GraphRAG', 'Clustering', 'Survival analysis'],
    },
  },
  {
    id: 'article-publie',
    fr: {
      date: '2026',
      title: 'Article publié',
      org: 'PFIA 2026, conférence APIA · co-auteur',
      text: "« Approche hybride LLM–ontologie pour la création d'un graphe de connaissances d'expertise d'accidents aéronautiques ».",
      tags: ['LLM', 'Ontologies', 'Graphes de connaissances'],
    },
    en: {
      date: '2026',
      title: 'Published paper',
      org: 'PFIA 2026, APIA conference · co-author',
      text: "“Approche hybride LLM–ontologie pour la création d'un graphe de connaissances d'expertise d'accidents aéronautiques” (in French): a hybrid LLM–ontology approach to building a knowledge graph of aviation accident expertise.",
      tags: ['LLM', 'Ontologies', 'Knowledge graphs'],
    },
  },
  {
    id: 'kg-builder',
    fr: {
      date: missing('[année à confirmer (2025 ?)]'),
      title: 'KG-Builder',
      org: 'Recherche appliquée',
      text: "Pipeline hybride NLP et LLM ; banc d'essai Mistral-large, Mixtral-8x7B et Llama-3.1-8B ; 93,4 % de F1 au meilleur score.",
      tags: ['NLP', 'LLM', 'Python'],
    },
    en: {
      date: missing('[year to be confirmed (2025?)]'),
      title: 'KG-Builder',
      org: 'Applied research',
      text: 'Hybrid NLP and LLM pipeline; benchmark of Mistral-large, Mixtral-8x7B and Llama-3.1-8B; best F1 score of 93.4%.',
      tags: ['NLP', 'LLM', 'Python'],
    },
  },
  {
    id: 'agent-conversationnel-dms',
    fr: {
      date: missing('[année à confirmer (2025 ?)]'),
      title: 'Agent conversationnel DMS',
      org: 'RAG sur graphe',
      text: "Agent LangGraph qui traduit les questions en requêtes SPARQL et répond à partir d'un graphe.",
      tags: ['LangGraph', 'SPARQL', 'RAG'],
    },
    en: {
      date: missing('[year to be confirmed (2025?)]'),
      title: 'DMS conversational agent',
      org: 'Graph-based RAG',
      text: 'LangGraph agent that translates questions into SPARQL queries and answers from a graph.',
      tags: ['LangGraph', 'SPARQL', 'RAG'],
    },
  },
  {
    id: 'ontologie-de-l-erp-kagoo',
    fr: {
      date: missing('[année à confirmer (2025 ?)]'),
      title: "Ontologie de l'ERP Kagoo",
      org: 'Modélisation sémantique',
      text: 'Schéma de plus de 100 tables réparties en 11 modules fonctionnels, modélisé en ontologie.',
      tags: ['Ontologies', 'SHACL', 'MariaDB'],
    },
    en: {
      date: missing('[year to be confirmed (2025?)]'),
      title: 'Kagoo ERP ontology',
      org: 'Semantic modelling',
      text: 'Schema of more than 100 tables across 11 functional modules, modelled as an ontology.',
      tags: ['Ontologies', 'SHACL', 'MariaDB'],
    },
  },
  {
    id: 'forensicai-v9',
    fr: {
      date: missing('[année à confirmer (2025 ?)]'),
      title: 'ForensicAI V9',
      org: 'Vision par ordinateur',
      text: "Détection zero-shot d'images générées par IA : 92,98 % d'AUC sur 120 000 images du jeu CIFAKE.",
      tags: ['Vision', 'Zero-shot'],
    },
    en: {
      date: missing('[year to be confirmed (2025?)]'),
      title: 'ForensicAI V9',
      org: 'Computer vision',
      text: 'Zero-shot detection of AI-generated images: 92.98% AUC on 120,000 images from the CIFAKE dataset.',
      tags: ['Vision', 'Zero-shot'],
    },
  },
];

export const experience: TimelineEntry[] = [
  {
    id: 'developpeur-ia-et-architecte',
    fr: {
      date: missing('[années] – auj.'),
      title: 'Développeur IA et architecte',
      org: 'Mobility Cloud (Kagoo), à distance',
      text: 'Services IA back-end et architecture de GOO AI, de la stratégie à la mise en production. Projets réalisés en équipe : Kagoo OS, GOO AI, Onboarding Kagoo et UTECQ Academy.',
      tags: ['Laravel', 'LangGraph', 'Kubernetes'],
    },
    en: {
      date: missing('[years] – present'),
      title: 'AI developer and architect',
      org: 'Mobility Cloud (Kagoo), remote',
      text: 'Back-end AI services and the architecture of GOO AI, from strategy to production. Team projects: Kagoo OS, GOO AI, Onboarding Kagoo and UTECQ Academy.',
      tags: ['Laravel', 'LangGraph', 'Kubernetes'],
    },
  },
  {
    id: 'formateur-en-ia',
    fr: {
      date: missing('[années] – auj.'),
      title: 'Formateur en IA',
      org: "Algorithmes d'IA, des bases aux agents",
      text: 'Régression linéaire et logistique, arbres de décision, KNN, Random Forest, SVM, clustering, réseaux de neurones, deep learning, Transformers, IA générative, RAG, agents IA, outils applicatifs et architecture de bout en bout.',
      tags: ['Machine learning', 'Deep learning', 'IA générative', 'Agents IA'],
    },
    en: {
      date: missing('[years] – present'),
      title: 'AI trainer',
      org: 'AI algorithms, from the basics to agents',
      text: 'Linear and logistic regression, decision trees, KNN, Random Forest, SVM, clustering, neural networks, deep learning, Transformers, generative AI, RAG, AI agents, application tools and end-to-end architecture.',
      tags: ['Machine learning', 'Deep learning', 'Generative AI', 'AI agents'],
    },
  },
  {
    id: 'developpeur-fullstack-freelance',
    fr: {
      date: '2020 – auj.',
      title: 'Développeur fullstack freelance',
      org: 'Conception de solutions informatiques',
      text: "Conception de solutions informatiques sur mesure, de l'analyse du besoin à la mise en ligne. Plusieurs projets réalisés sont aujourd'hui en ligne.",
      tags: ['Architecture logicielle', 'Web et mobile', 'IA'],
    },
    en: {
      date: '2020 – present',
      title: 'Freelance full-stack developer',
      org: 'Software solution design',
      text: 'Design of custom software solutions, from needs analysis to going live. Several of the projects I delivered are live today.',
      tags: ['Software architecture', 'Web and mobile', 'AI'],
    },
  },
  {
    id: 'solvilo',
    fr: {
      date: missing('[année à confirmer (2025 ?)]'),
      title: 'Solvilo',
      org: 'Architecte, de la conception au déploiement',
      text: "Plateforme IA d'aide à la résolution des différends, en microservices : Spring Boot, FastAPI pour le traitement des données et l'IA, React pour l'interface.",
      tags: ['Spring Boot', 'FastAPI', 'React'],
    },
    en: {
      date: missing('[year to be confirmed (2025?)]'),
      title: 'Solvilo',
      org: 'Architect, from design to deployment',
      text: 'AI platform for dispute resolution, built as microservices: Spring Boot, FastAPI for data processing and AI, React for the interface.',
      tags: ['Spring Boot', 'FastAPI', 'React'],
    },
  },
  {
    id: 'bailleurnet-et-experience-patient',
    fr: {
      date: missing('[année à confirmer (2025 ?)]'),
      title: 'BailleurNet et Expérience patient',
      org: 'Applications web, back-end et front-end',
      text: 'BailleurNet : API Laravel et interface Angular 18. Expérience patient : WordPress et ACF.',
      tags: ['Laravel', 'Angular', 'WordPress'],
    },
    en: {
      date: missing('[year to be confirmed (2025?)]'),
      title: 'BailleurNet and Patient Experience',
      org: 'Web applications, back end and front end',
      text: 'BailleurNet: Laravel API and Angular 18 interface. Patient Experience: WordPress and ACF.',
      tags: ['Laravel', 'Angular', 'WordPress'],
    },
  },
  {
    id: 'enseignant-benevole-de-francais',
    fr: {
      date: missing('[années]'),
      title: 'Enseignant bénévole de français',
      org: 'Organisation internationale de la Francophonie (OIF)',
      text: 'Université des langues et des études internationales (ULIS), Hanoï.',
      tags: [],
    },
    en: {
      date: missing('[years]'),
      title: 'Volunteer French teacher',
      org: 'International Organisation of La Francophonie (OIF)',
      text: 'University of Languages and International Studies (ULIS), Hanoi.',
      tags: [],
    },
  },
];

export const education: Education[] = [
  {
    id: 'iai-cameroun',
    status: 'done',
    fr: {
      title: "Diplôme d'ingénieur en génie logiciel",
      school: "Institut Africain d'Informatique (IAI-Cameroun)",
      place: ['Cameroun', missing('· [année]')],
      statusLabel: 'Obtenu',
    },
    en: {
      title: 'Software engineering degree',
      school: 'African Institute of Computer Science (IAI-Cameroun)',
      place: ['Cameroon', missing('· [year]')],
      statusLabel: 'Completed',
    },
  },
  {
    id: 'ifi-master',
    status: 'ongoing',
    fr: {
      title: 'Master 2 Systèmes intelligents et multimédia',
      school: "Institut de la Francophonie pour l'Informatique (IFI), Université Nationale du Vietnam",
      place: 'Hanoï, Vietnam',
      statusLabel: 'En cours',
    },
    en: {
      title: "Master's degree (M2) in Intelligent Systems and Multimedia",
      school: 'Francophone Institute of Computer Science (IFI), Vietnam National University',
      place: 'Hanoi, Vietnam',
      statusLabel: 'In progress',
    },
  },
  {
    id: 'la-rochelle',
    status: 'ongoing',
    fr: {
      title: 'Double diplôme de master',
      school: 'La Rochelle Université',
      place: 'La Rochelle, France',
      statusLabel: 'En cours',
      note: "Cursus conjoint avec l'IFI.",
    },
    en: {
      title: "Double master's degree",
      school: 'La Rochelle Université',
      place: 'La Rochelle, France',
      statusLabel: 'In progress',
      note: 'Joint programme with IFI.',
    },
  },
  {
    id: 'gci-world-2026',
    status: 'year',
    fr: {
      title: 'GCI World 2026 · Introduction à la data science',
      school: 'Omnicampus, laboratoire Matsuo-Iwasawa, Université de Tokyo',
      place: 'En ligne · septembre 2026',
      statusLabel: '2026',
    },
    en: {
      title: 'GCI World 2026 · Introduction to Data Science',
      school: 'Omnicampus, Matsuo-Iwasawa Lab, University of Tokyo',
      place: 'Online · September 2026',
      statusLabel: '2026',
    },
  },
];
