import type { APIRoute } from 'astro';
import { isPublicHost } from '../lib/site';

// The preview site tells search engines to stay away; the real site welcomes them.
export const GET: APIRoute = ({ site, url }) => {
  const preview = import.meta.env.PUBLIC_PREVIEW === 'true' || !isPublicHost(url.hostname);
  const sitemap = new URL(import.meta.env.BASE_URL.replace(/\/?$/, '/') + 'sitemap-index.xml', site).href;
  // X's card bot may read preprod so share previews can be tested there; search engines may not.
  const body = preview
    ? 'User-agent: Twitterbot\nAllow: /\n\nUser-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain' } });
};
