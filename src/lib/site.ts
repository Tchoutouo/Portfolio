// Adresse publique du site, pour les liens absolus (e-mails, métadonnées, sitemap).
// Valeur publique lue au build ; https://yvaltt.com par défaut.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://yvaltt.com').replace(/\/+$/, '');
