// Fetches official match data from GRID Open Access (Riot's data partner) and writes it to src/data/grid/.
// Runs in GitHub Actions before the build, with the key from the GRID_API_KEY secret.
// If anything fails, the last good file in the repo stays as it is, so the site always builds.
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';

const KEY = process.env.GRID_API_KEY;
const OUT = new URL('../src/data/grid/', import.meta.url);
const CD = 'https://api-op.grid.gg/central-data/graphql';
const SS = 'https://api-op.grid.gg/live-data-feed/series-state/graphql';

async function gql(url, query, variables = {}) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': KEY }, body: JSON.stringify({ query, variables }) });
  if (!r.ok) throw new Error(`${url} ${r.status}`);
  const j = await r.json();
  if (j.errors) throw new Error(JSON.stringify(j.errors).slice(0, 300));
  return j.data;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function seriesIn(from, to) {
  const all = [];
  let after = null;
  for (let page = 0; page < 20; page++) {
    const d = await gql(CD, `query($from: String!, $to: String!, $after: Cursor) {
      allSeries(first: 50, after: $after, filter: { titleId: "3", startTimeScheduled: { gte: $from, lte: $to } }, orderBy: StartTimeScheduled, orderDirection: ASC) {
        pageInfo { hasNextPage endCursor }
        edges { node { id startTimeScheduled format { name nameShortened } tournament { id name nameShortened }
          teams { baseInfo { id name nameShortened logoUrl } } } } } }`, { from, to, after });
    all.push(...d.allSeries.edges.map((e) => e.node));
    if (!d.allSeries.pageInfo.hasNextPage) break;
    after = d.allSeries.pageInfo.endCursor;
  }
  return all;
}

async function state(id) {
  const d = await gql(SS, `{ seriesState(id: "${id}") { finished teams { id won score } } }`);
  return d.seriesState;
}

async function worlds2026() {
  const list = (await seriesIn('2026-09-15T00:00:00Z', '2026-11-30T00:00:00Z')).filter((s) => /^Worlds - 2026/.test(s.tournament?.name ?? ''));
  // Finished results never change, so only ask GRID about series we don't have a final result for yet.
  const file = new URL('worlds-2026.json', OUT);
  const saved = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { matches: [] };
  const done = new Map(saved.matches.filter((m) => m.finished).map((m) => [m.id, m]));
  const matches = [];
  for (const s of list) {
    if (done.has(s.id)) { matches.push(done.get(s.id)); continue; }
    let st = null;
    try { st = await state(s.id); } catch (e) { console.warn('state failed', s.id, String(e).slice(0, 160)); }
    await sleep(11000); // Open Access allows 6 requests a minute
    const stage = /Swiss/.test(s.tournament.name) ? 'Swiss' : /Knockout/.test(s.tournament.name) ? 'Knockouts' : s.tournament.nameShortened ?? s.tournament.name;
    matches.push({
      id: s.id, start: s.startTimeScheduled, stage, format: s.format?.nameShortened ?? s.format?.name ?? null,
      finished: !!st?.finished,
      teams: s.teams.map((t) => {
        const ts = st?.teams?.find((x) => String(x.id) === String(t.baseInfo.id));
        return { id: t.baseInfo.id, name: t.baseInfo.name, short: t.baseInfo.nameShortened ?? null, logo: t.baseInfo.logoUrl ?? null, score: ts?.score ?? null, won: ts?.won ?? null };
      }),
    });
  }
  return { event: 'Worlds 2026', source: 'GRID Open Access', updated: new Date().toISOString(), matches };
}

// Team logos are saved into the site (public/grid/logos) so pages don't depend on GRID's servers.
async function saveLogos(data) {
  const dir = new URL('../public/grid/logos/', import.meta.url);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const done = new Map();
  for (const m of data.matches) for (const t of m.teams) {
    if (!t.logo) continue;
    if (!done.has(t.id)) {
      let file = null;
      try {
        const r = await fetch(t.logo);
        if (r.ok) {
          const type = r.headers.get('content-type') ?? '';
          const ext = type.includes('svg') ? 'svg' : type.includes('webp') ? 'webp' : type.includes('jpeg') ? 'jpg' : 'png';
          file = `grid/logos/${t.id}.${ext}`;
          writeFileSync(new URL(`${t.id}.${ext}`, dir), Buffer.from(await r.arrayBuffer()));
        }
      } catch {}
      if (!file) { // keep a logo saved by an earlier run
        const old = ['png', 'svg', 'webp', 'jpg'].map((e) => `grid/logos/${t.id}.${e}`).find((f) => existsSync(new URL(`../public/${f}`, import.meta.url)));
        file = old ?? null;
      }
      done.set(t.id, file);
    }
    t.logoFile = done.get(t.id);
  }
}

if (!KEY) { console.log('GRID_API_KEY not set: keeping the saved data.'); process.exit(0); }
try {
  const data = await worlds2026();
  if (!data.matches.length) throw new Error('no Worlds 2026 series returned');
  if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true });
  await saveLogos(data);
  writeFileSync(new URL('worlds-2026.json', OUT), JSON.stringify(data, null, 2) + '\n');
  console.log(`GRID: saved ${data.matches.length} Worlds 2026 series.`);
} catch (e) {
  console.warn('GRID fetch failed, keeping the saved data:', String(e).slice(0, 300));
}
