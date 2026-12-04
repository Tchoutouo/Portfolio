// Publications et thèmes de recherche, extraits de Publications.dc.html.
// Le titre d'un article reste dans sa langue d'origine ; la version anglaise ajoute une glose.
import type { Publication, ResearchTheme } from '@/lib/content/schemas';
import { missing } from '@/lib/content/missing';

export const researchThemes: ResearchTheme[] = [
  {
    color: '#00C9D8',
    fr: {
      title: 'Graphes de connaissances et ontologies',
      text: 'Construire des graphes fiables à partir de textes, en combinant LLM et ontologies.',
    },
    en: {
      title: 'Knowledge graphs and ontologies',
      text: 'Building reliable graphs from text by combining LLMs and ontologies.',
    },
  },
  {
    color: '#C6F15B',
    fr: {
      title: 'GraphRAG',
      text: 'Coupler recherche augmentée et graphes pour des réponses traçables, jusque dans le domaine de la santé.',
    },
    en: {
      title: 'GraphRAG',
      text: 'Coupling retrieval-augmented generation and graphs for traceable answers, including in healthcare.',
    },
  },
  {
    color: '#F47721',
    fr: {
      title: 'IA agentique',
      text: "Des agents qui raisonnent, utilisent des outils et s'appuient sur des données structurées.",
    },
    en: { title: 'Agentic AI', text: 'Agents that reason, use tools and rely on structured data.' },
  },
];

export const publications: Publication[] = [
  {
    id: 'egc-2027',
    status: 'accepted',
    bibtex: missing('@inproceedings{egc2027graphrag,\n  title     = {GraphRAG Hybride pour le Cancer du Sein : Clustering par Distance de Gower, Routage par M\\\'edo\\"ide et Association avec la Survie},\n  author    = {[Auteurs]},\n  booktitle = {Extraction et Gestion des Connaissances (EGC)},\n  year      = {2027},\n  note      = {Accept\\\'e, \\`a para\\^itre}\n}'),
    fr: {
      year: '2027',
      venue: 'EGC 2027 · Extraction et Gestion des Connaissances',
      title: 'GraphRAG Hybride pour le Cancer du Sein : Clustering par Distance de Gower, Routage par Médoïde et Association avec la Survie',
      authors: missing('[Auteurs à préciser]'),
      abstract: ['Accepté, publication à venir.', missing('[Résumé à ajouter.]')],
      tags: ['GraphRAG', 'Clustering', 'Analyse de survie', 'Santé'],
    },
    en: {
      year: '2027',
      venue: 'EGC 2027 · Knowledge Extraction and Management',
      title: 'GraphRAG Hybride pour le Cancer du Sein : Clustering par Distance de Gower, Routage par Médoïde et Association avec la Survie',
      gloss: 'Hybrid GraphRAG for breast cancer: Gower-distance clustering, medoid routing and survival association.',
      authors: missing('[Authors to be confirmed]'),
      abstract: ['Accepted, publication forthcoming.', missing('[Abstract to add.]')],
      tags: ['GraphRAG', 'Clustering', 'Survival analysis', 'Healthcare'],
    },
  },
  {
    id: 'pfia-2026',
    status: 'published',
    bibtex: missing("@inproceedings{pfia2026kg,\n  title     = {Approche hybride LLM--ontologie pour la cr\\'eation d'un graphe de connaissances d'expertise d'accidents a\\'eronautiques},\n  author    = {[Auteurs]},\n  booktitle = {Plate-Forme Intelligence Artificielle (PFIA), conf\\'erence APIA},\n  year      = {2026}\n}"),
    fr: {
      year: '2026',
      venue: 'PFIA 2026 · conférence APIA · co-auteur',
      title: "Approche hybride LLM–ontologie pour la création d'un graphe de connaissances d'expertise d'accidents aéronautiques",
      authors: ['Yvan Tchoutouo (co-auteur)', missing('· [autres auteurs à préciser]')],
      abstract: missing('[Résumé à ajouter.]'),
      tags: ['LLM', 'Ontologies', 'Graphes de connaissances'],
    },
    en: {
      year: '2026',
      venue: 'PFIA 2026 · APIA conference · co-author',
      title: "Approche hybride LLM–ontologie pour la création d'un graphe de connaissances d'expertise d'accidents aéronautiques",
      gloss: 'A hybrid LLM–ontology approach to building a knowledge graph of aviation accident expertise.',
      authors: ['Yvan Tchoutouo (co-author)', missing('· [other authors to be confirmed]')],
      abstract: missing('[Abstract to add.]'),
      tags: ['LLM', 'Ontologies', 'Knowledge graphs'],
    },
  },
  {
    id: 'troisieme-article',
    status: 'preparation',
    bibtex: missing('[Référence disponible à la publication]'),
    fr: {
      year: 'Fin 2026',
      venue: 'Soumission prévue',
      title: missing('[Titre à préciser]'),
      authors: missing('[Auteurs à préciser]'),
      abstract: 'Issu de mon sujet de stage, sur lequel je travaille actuellement.',
      tags: ['En cours'],
    },
    en: {
      year: 'Late 2026',
      venue: 'Submission planned',
      title: missing('[Title to be confirmed]'),
      authors: missing('[Authors to be confirmed]'),
      abstract: 'Based on my internship topic, which I am currently working on.',
      tags: ['Ongoing'],
    },
  },
];
