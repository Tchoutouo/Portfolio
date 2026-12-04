// Coordonnées et liens d'Yvan (Home.dc.html : canaux de contact, pied de page).
import type { Profile } from '@/lib/content/schemas';
import { missing } from '@/lib/content/missing';

export const profile: Profile = {
  name: 'Yvan Valdes Tchoutouo Tcheunjio',
  shortName: 'Yvan Tchoutouo',
  // Adresse affichée et destinataire du formulaire, en attendant l'adresse professionnelle.
  contactEmail: 'yvantchoutouo13@gmail.com',
  proEmail: missing('[contact@yvaltt.com à configurer]'),
  phones: [
    { display: '+84 858 754 003', href: 'tel:+84858754003', country: 'vn' },
    { display: '+237 655 447 247', href: 'tel:+237655447247', country: 'cm' },
  ],
  linkedin: { label: 'Valdes Tchoutouo', href: 'https://www.linkedin.com/in/valdes-tchoutouo-337b861b0/' },
  github: { label: 'github.com/Tchoutouo', href: 'https://github.com/Tchoutouo' },
  scholar: missing('[Lien Google Scholar à préciser]'),
  cv: {
    fr: missing('[CV en français (PDF) à fournir]'),
    en: missing('[English CV (PDF) to provide]'),
  },
  timeZone: 'Asia/Ho_Chi_Minh',
};
