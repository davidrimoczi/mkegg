import type { APIRoute } from 'astro';
import { LEAGUES } from '../data/leagues';

// Every page that isn't an article (EmDash's /sitemap.xml lists the articles).
export const GET: APIRoute = ({ site }) => {
  const paths = [
    '/', '/news/', '/interviews/', '/features/', '/analysis/', '/featured/',
    ...LEAGUES.flatMap((l) => [`/${l.slug}/`, `/${l.slug}/articles/`]),
    '/about/', '/standards/', '/authors/damilosk/', '/privacy/', '/cookies/',
  ];
  const urls = paths.map((p) => `  <url><loc>${new URL(p, site).href}</loc></url>`).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
