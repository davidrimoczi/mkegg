import type { APIRoute } from 'astro';
import { isPublicHost } from '../lib/site';

// The preview site tells search engines to stay away; the real site welcomes them.
export const GET: APIRoute = ({ site, url }) => {
  const preview = import.meta.env.PUBLIC_PREVIEW === 'true' || !isPublicHost(url.hostname);
  const sitemaps = ['sitemap.xml', 'sitemap-pages.xml'].map((f) => `Sitemap: ${new URL('/' + f, site).href}`).join('\n');
  // X's card bot may read preprod so share previews can be tested there; search engines may not.
  const body = preview
    ? 'User-agent: Twitterbot\nAllow: /\n\nUser-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\n\n${sitemaps}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain' } });
};
