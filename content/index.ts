// Point d'entrée de tous les contenus. Les pages passent par src/lib/content/resolve.ts.
import type { Content } from '@/lib/content/schemas';
import { blogFeatured, blogPlaceholders, blogThemeColors } from './blog-placeholders';
import { education, experience, research } from './career';
import { caseStudies } from './case-studies';
import { graphEdges, graphNodes } from './graph';
import { otherProjects, stats } from './home';
import { profile } from './profile';
import { projects } from './projects';
import { publications, researchThemes } from './publications';
import { services } from './services';
import { iconColors, skillBranches, skillCategories } from './skills';

export const content: Content = {
  profile,
  stats,
  otherProjects,
  projects,
  caseStudies,
  research,
  experience,
  education,
  publications,
  researchThemes,
  services,
  skillCategories,
  skillBranches,
  iconColors,
  graphNodes,
  graphEdges,
  blogThemeColors,
  blogFeatured,
  blogPlaceholders,
};
