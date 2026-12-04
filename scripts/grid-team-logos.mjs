// One-off (re-runnable): find each team in src/data/leagues.ts on GRID and save its logo
// to public/teams/<code>.<ext>. Writes src/data/grid/team-logos.json (team name -> file).
// Needs GRID_API_KEY. Keeps logos already saved if a team isn't found.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const KEY = process.env.GRID_API_KEY;
const CD = 'https://api-op.grid.gg/central-data/graphql';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MAP = new URL('../src/data/grid/team-logos.json', import.meta.url);
const DIR = new URL('../public/teams/', import.meta.url);
if (!KEY) { console.log('No GRID_API_KEY, nothing to do.'); process.exit(0); }
mkdirSync(DIR, { recursive: true });

const src = readFileSync(new URL('../src/data/leagues.ts', import.meta.url), 'utf8');
const teams = [...src.matchAll(/\{ name: '((?:[^'\\]|\\.)*)', short: '([^']+)' \}/g)].map((m) => ({ name: m[1].replace(/\\'/g, "'"), short: m[2] }));
const map = existsSync(MAP) ? JSON.parse(readFileSync(MAP, 'utf8')) : {};
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
// Names GRID may know under another spelling.
const ALIAS = { 'Kiwoom DRX': ['DRX'], 'HANJIN BRION': ['BRION', 'OKSavingsBank BRION'], 'DN SOOPers': ['DN Freecs', 'Kwangdong Freecs'], 'BNK FEARX': ['FearX'], 'Ultra Prime': ['Ultra Prime Esports'], "Anyone's Legend": ['Anyones Legend'], 'GIANTX': ['GIANTX', 'GiantX'], 'Natus Vincere': ['NAVI'] };

async function find(name, short) {
  for (const q of [name, ...(ALIAS[name] ?? []), short]) {
    const r = await fetch(CD, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': KEY },
      body: JSON.stringify({ query: `query($q: String!) { teams(first: 20, filter: { titleId: "3", name: { contains: $q } }) { edges { node { id name nameShortened logoUrl } } } }`, variables: { q } }) });
    const j = await r.json();
    await sleep(4000);
    if (j.errors) { console.log('GRID error for', q, JSON.stringify(j.errors).slice(0, 200)); continue; }
    const nodes = (j.data?.teams?.edges ?? []).map((e) => e.node).filter((n) => n.logoUrl);
    const hit = nodes.find((n) => norm(n.name) === norm(q)) ?? nodes.find((n) => norm(n.nameShortened ?? '') === norm(short)) ?? (q !== short ? nodes[0] : undefined);
    if (hit) return hit;
  }
  return null;
}

for (const t of teams) {
  try {
    const hit = await find(t.name, t.short);
    if (!hit) { console.log('not found:', t.name); continue; }
    const res = await fetch(hit.logoUrl);
    if (!res.ok) { console.log('logo download failed:', t.name); continue; }
    const type = res.headers.get('content-type') ?? '';
    const ext = type.includes('svg') ? 'svg' : type.includes('webp') ? 'webp' : type.includes('jpeg') ? 'jpg' : 'png';
    const file = `teams/${t.short.toLowerCase()}.${ext}`;
    writeFileSync(new URL(`../public/${file}`, import.meta.url), Buffer.from(await res.arrayBuffer()));
    map[t.name] = { file, grid: hit.name, gridId: hit.id };
    console.log('ok:', t.name, '->', hit.name);
  } catch (e) { console.log('failed:', t.name, e.message); }
}
writeFileSync(MAP, JSON.stringify(map, null, 2) + '\n');
console.log(`Saved ${Object.keys(map).length} of ${teams.length} team logos.`);
