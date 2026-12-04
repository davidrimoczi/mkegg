// One-off: which LoL series does GRID have scheduled for early 2027? Writes probe-lec.json.
import { writeFileSync } from 'node:fs';
const KEY = process.env.GRID_API_KEY;
const CD = 'https://api-op.grid.gg/central-data/graphql';
async function gql(query, variables = {}) {
  const r = await fetch(CD, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': KEY }, body: JSON.stringify({ query, variables }) });
  const j = await r.json();
  if (j.errors) throw new Error(JSON.stringify(j.errors).slice(0, 400));
  return j.data;
}
const all = [];
let after = null;
for (let page = 0; page < 20; page++) {
  const d = await gql(`query($after: Cursor) {
    allSeries(first: 50, after: $after, filter: { titleId: "3", startTimeScheduled: { gte: "2026-12-01T00:00:00Z", lte: "2027-04-30T00:00:00Z" } }, orderBy: StartTimeScheduled, orderDirection: ASC) {
      totalCount pageInfo { hasNextPage endCursor }
      edges { node { id startTimeScheduled format { nameShortened } tournament { id name nameShortened }
        teams { baseInfo { name nameShortened } } } } } }`, { after });
  all.push(...d.allSeries.edges.map((e) => e.node));
  if (!d.allSeries.pageInfo.hasNextPage) break;
  after = d.allSeries.pageInfo.endCursor;
  await new Promise((r) => setTimeout(r, 11000));
}
const tournaments = {};
for (const s of all) tournaments[s.tournament?.name ?? '?'] = (tournaments[s.tournament?.name ?? '?'] ?? 0) + 1;
const lec = all.filter((s) => /LEC/i.test(s.tournament?.name ?? '')).map((s) => ({
  at: s.startTimeScheduled, tournament: s.tournament.name, format: s.format?.nameShortened,
  teams: s.teams.map((t) => t.baseInfo.nameShortened || t.baseInfo.name),
}));
writeFileSync('probe-lec.json', JSON.stringify({ fetched: new Date().toISOString(), total: all.length, tournaments, lec }, null, 2));
console.log(all.length, 'series;', lec.length, 'LEC');
