import type { ProjectView } from '@/lib/content/resolve';
import type { IconName } from '@/lib/icons';

export type GraphNodeType = 'domain' | 'project' | 'tech';

/** Nœud prêt à afficher, dans la langue de la page ; x, y dans le repère 1000 × 620. */
export type GraphNodeView = {
  id: string;
  type: GraphNodeType;
  x: number;
  y: number;
  label: string;
  desc: string | null;
  icon?: IconName;
  monogram?: string;
  /** Slug du projet, pour un nœud « projet ». */
  project?: string;
};

/** Tout ce que le graphe reçoit du serveur (sérialisable). */
export type GraphData = {
  nodes: GraphNodeView[];
  edges: [string, string][];
  /** Projets des nœuds « projet » : résumé de la fiche et fenêtre Détails. */
  projects: Record<string, ProjectView>;
  /** Nœud choisi d'office (GOO AI dans la maquette). */
  initial: string;
  placeholders: boolean;
};
