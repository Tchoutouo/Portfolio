// Accueil (Home.dc.html) : chiffres de la veilleuse et « Quelques autres projets ».
// Les libellés viennent des messages (home.stYears, home.stProjects, home.stPapers).
import type { Stat } from '@/lib/content/schemas';

export const stats: Stat[] = [
  { key: 'years', value: 6, plus: true },
  { key: 'projects', value: 15, plus: true },
  { key: 'papers', value: 2, plus: false },
];

export const otherProjects: string[] = ['kg-builder', 'agent-dms', 'bailleurnet', 'experience-patient', 'smarteventai', 'forensicai-v9'];
