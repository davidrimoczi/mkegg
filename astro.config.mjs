// @ts-check
// M/KE runs on Cloudflare Workers with EmDash as the CMS (content in D1, media in R2).
// Two Workers from one repo: preprod (preprod.mkegg.com, default) and production (mkegg.com).
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import { d1, r2 } from '@emdash-cms/cloudflare';
import { defineConfig } from 'astro/config';
import emdash from 'emdash/astro';

export default defineConfig({
  site: process.env.SITE_URL || 'https://mkegg.com',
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
