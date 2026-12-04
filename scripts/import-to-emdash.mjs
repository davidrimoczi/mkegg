// Imports the converted articles (scripts/md-to-emdash.mjs output) into a running EmDash site:
// uploads every photo to its media library, then creates the articles with tags and byline.
// Local:  node scripts/import-to-emdash.mjs <dir> http://localhost:4321 --dev
// Remote: EMDASH_TOKEN=ec_pat_... node scripts/import-to-emdash.mjs <dir> https://preprod.mkegg.com
// (The token comes from the admin's API tokens screen; keep it in an environment variable, never in code.)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { EmDashClient } from 'emdash/client';

const [, , DIR, URL_, flag] = process.argv;
const client = new EmDashClient({ baseUrl: URL_, devBypass: flag === '--dev', token: process.env.EMDASH_TOKEN });
const seed = JSON.parse(readFileSync(join(DIR, 'import.json'), 'utf8'));
const uploaded = new Map();

async function resolveMedia(v) {
  if (!v || typeof v !== 'object') return v;
  if (Array.isArray(v)) return Promise.all(v.map(resolveMedia));
  if (v.$media) {
    const { file, alt, filename } = v.$media;
    if (!uploaded.has(file)) {
      const item = await client.mediaUpload(readFileSync(join(DIR, file)), filename, { alt });
      uploaded.set(file, item);
      console.log('  photo', filename);
    }
    const m = uploaded.get(file);
    return { provider: 'local', id: m.id, alt: alt ?? m.alt ?? undefined, filename: m.filename, mimeType: m.mimeType, width: m.width ?? undefined, height: m.height ?? undefined, meta: { storageKey: m.storageKey } };
  }
  const out = {};
  for (const [k, x] of Object.entries(v)) out[k] = await resolveMedia(x);
  return out;
}

for (const post of seed.content.articles) {
  const data = await resolveMedia(post.data);
  for (const k of Object.keys(data)) if (data[k] === undefined || (Array.isArray(data[k]) && !data[k].length)) delete data[k];
  try {
    const item = await client.create('articles', {
      data, slug: post.slug, status: 'draft',
      publishedAt: data.date ?? null, createdAt: data.date ?? null,
    });
    if (post.status === 'published') await client.publish('articles', item.id);
    console.log(post.status === 'published' ? 'published' : 'draft    ', post.slug);
  } catch (e) {
    console.log('FAILED', post.slug, e.message, JSON.stringify(e.details ?? {}).slice(0, 300));
  }
}
console.log(`Done: ${seed.content.articles.length} articles, ${uploaded.size} photos.`);
