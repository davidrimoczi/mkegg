// @ts-check
// M/KE runs on Cloudflare Workers with EmDash as the CMS (content in D1, media in R2).
// Two Workers from one repo: preprod (preprod.mkegg.com, default) and production (mkegg.com).
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import { d1, r2 } from '@emdash-cms/cloudflare';
import { defineConfig } from 'astro/config';
import emdash from 'emdash/astro';

// Production is built with CLOUDFLARE_ENV=production (a build variable on the "mkegg" Worker).
// The editor lives at cms.mkegg.com/_emdash/admin (passkeys belong to that hostname).
// Note: EmDash 1.7.0 ignores `allowedOrigins` at runtime, so we don't share passkeys across hosts.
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
    }),
  ],
  devToolbar: { enabled: false },
});
