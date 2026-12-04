// @ts-check
// M/KE runs on Cloudflare Workers with EmDash as the CMS (content in D1, media in R2).
// Two Workers from one repo: preprod (preprod.mkegg.com, default) and production (mkegg.com).
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import { d1, r2 } from '@emdash-cms/cloudflare';
import { defineConfig } from 'astro/config';
import emdash from 'emdash/astro';

// Production is built with CLOUDFLARE_ENV=production (a build variable on the "mkegg" Worker).
// Its editor runs at cms.mkegg.com before launch; passkeys belong to mkegg.com so they keep
// working on mkegg.com/_emdash/admin after the switch.
const PRODUCTION = process.env.CLOUDFLARE_ENV === 'production';
const SITE = PRODUCTION ? 'https://mkegg.com' : process.env.SITE_URL || 'https://preprod.mkegg.com';

export default defineConfig({
  site: SITE,
  output: 'server',
  adapter: cloudflare(),
  trailingSlash: 'ignore',
  integrations: [
    react(),
    emdash({
      database: d1({ binding: 'DB', session: 'auto', coalesce: true }),
      storage: r2({ binding: 'MEDIA' }),
      ...(PRODUCTION ? { siteUrl: SITE, allowedOrigins: ['https://cms.mkegg.com'] } : {}),
    }),
  ],
  devToolbar: { enabled: false },
});
