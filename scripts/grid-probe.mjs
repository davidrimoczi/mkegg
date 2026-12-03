// One-off check of what GRID Open Access gives us. Prints no secrets; writes a summary to grid-probe.json.
import { writeFileSync } from 'node:fs';
const KEY = process.env.GRID_API_KEY;
const out = { keyPresent: !!KEY };
const q = async (url, query, variables = {}) => {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': KEY }, body: JSON.stringify({ query, variables }) });
  const text = await r.text();
  try { return { status: r.status, ...JSON.parse(text) }; } catch { return { status: r.status, text: text.slice(0, 300) }; }
};
const CD = 'https://api-op.grid.gg/central-data/graphql';
const SS = 'https://api-op.grid.gg/live-data-feed/series-state/graphql';
if (KEY) {
  out.queryFields = await q(CD, '{ __schema { queryType { fields { name args { name } } } } }');
  out.titles = await q(CD, '{ titles { id name } }');
  const now = new Date();
  const from = new Date(now.getTime() - 120 * 864e5).toISOString();
  const to = new Date(now.getTime() + 90 * 864e5).toISOString();
  out.series = await q(CD, `query($from: String!, $to: String!) { allSeries(first: 50, filter: { titleId: "3", startTimeScheduled: { gte: $from, lte: $to } }, orderBy: StartTimeScheduled, orderDirection: DESC) { totalCount edges { node { id startTimeScheduled tournament { id name nameShortened } teams { baseInfo { id name } } } } } }`, { from, to });
  out.tournaments = await q(CD, '{ tournaments(first: 50, filter: { title: { id: { in: ["3"] } } }) { totalCount edges { node { id name nameShortened startDate endDate } } } }');
  const sid = out.series?.data?.allSeries?.edges?.find((e) => new Date(e.node.startTimeScheduled) < now)?.node?.id;
  if (sid) out.seriesState = await q(SS, `{ seriesState(id: "${sid}") { id finished teams { id name won score players { id name kills deaths } } games { id finished } } }`);
}
writeFileSync('grid-probe.json', JSON.stringify(out, null, 2));
console.log('done, keyPresent=' + out.keyPresent);
