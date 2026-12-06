import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

/**
 * /robots.txt : tout le site est ouvert aux robots, sauf l'API. Les images de partage (/og/)
 * restent permises : LinkedIn, WhatsApp et X les lisent en respectant ce fichier.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
