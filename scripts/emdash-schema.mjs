// Adds (or updates) the "Match tracker" block type and the articles' "Match trackers" field
// on a live EmDash site, from seed/seed.json. Safe to run again: it only changes what differs.
// Usage: EMDASH_TOKEN=… node scripts/emdash-schema.mjs https://preprod.mkegg.com
// The token needs the "Schema: write" scope (admin → API tokens). Keep it in a secret, never in code.
import { readFileSync } from 'node:fs';

const base = (process.argv[2] || '').replace(/\/$/, '');
const token = process.env.EMDASH_TOKEN;
const cookie = process.env.EMDASH_COOKIE; // local testing only (dev-bypass session)
if (!base || (!token && !cookie)) { console.error('Usage: EMDASH_TOKEN=… node scripts/emdash-schema.mjs <site url>'); process.exit(1); }
const seed = JSON.parse(readFileSync(new URL('../seed/seed.json', import.meta.url), 'utf8'));

async function api(method, path, body) {
  const res = await fetch(`${base}/_emdash/api${path}`, {
    method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : { Cookie: cookie }), 'Content-Type': 'application/json', 'X-EmDash-Request': '1', Origin: base },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, json };
}

// 1. Block type
for (const slug of ['match']) {
  const def = seed.blockTypes.find((b) => b.slug === slug);
  const fields = def.versions.find((v) => v.version === def.currentVersion).fields;
  const got = await api('GET', `/schema/block-types/${slug}`);
  // A token with only "Schema: write" can't read: then just try to create it (an existing one is reported, not changed).
  const cantRead = got.json?.error?.code === 'INSUFFICIENT_SCOPE';
  if (cantRead || got.status === 404 || got.json?.error?.code === 'BLOCK_TYPE_NOT_FOUND') {
    const r = await api('POST', '/schema/block-types', { slug, label: def.label, description: def.description, icon: def.icon, fields });
    const exists = !r.ok && /exist|conflict|duplicate|unique/i.test(JSON.stringify(r.json));
    console.log(r.ok ? `Created block type "${slug}"` : exists ? `Block type "${slug}" already exists (left as it is)` : `Create "${slug}" failed: ${r.status} ${JSON.stringify(r.json)}`);
    if (!r.ok && !exists) process.exit(1);
  } else if (got.ok) {
    const item = got.json.data.item;
    const active = item.versions.find((v) => v.active) ?? item.versions[item.versions.length - 1];
    if (JSON.stringify(active.fields) === JSON.stringify(fields)) { console.log(`Block type "${slug}" already up to date`); continue; }
    const r = await api('PUT', `/schema/block-types/${slug}`, { expectedFingerprint: active.fingerprint, label: def.label, description: def.description, icon: def.icon, fields });
    console.log(r.ok ? `Updated block type "${slug}"` : `Update "${slug}" failed: ${r.status} ${JSON.stringify(r.json)}`);
    if (!r.ok) process.exit(1);
  } else {
    console.error(`Could not read block type "${slug}": ${got.status} ${JSON.stringify(got.json)}`);
    process.exit(1);
  }
}

// 2. Articles field
const want = seed.collections.find((c) => c.slug === 'articles').fields.find((f) => f.slug === 'matches');
const list = await api('GET', '/schema/collections/articles/fields');
const items = list.ok ? (list.json.data?.items ?? list.json.data ?? []) : [];
if (items.some((f) => f.slug === 'matches')) console.log('Field "matches" already on articles');
else {
  const r = await api('POST', '/schema/collections/articles/fields', { slug: want.slug, label: want.label, type: want.type, validation: want.validation });
  const exists = !r.ok && /exist|conflict|duplicate|unique/i.test(JSON.stringify(r.json));
  console.log(r.ok ? 'Added field "matches" to articles' : exists ? 'Field "matches" already on articles' : `Add field failed: ${r.status} ${JSON.stringify(r.json)}`);
  if (!r.ok && !exists) process.exit(1);
}
