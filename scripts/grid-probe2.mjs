import { writeFileSync } from 'node:fs';
const KEY = process.env.GRID_API_KEY; const out = {};
const SS = 'https://api-op.grid.gg/live-data-feed/series-state/graphql';
const q = async (name, query) => { const r = await fetch(SS, { method: 'POST', headers: { 'x-api-key': KEY, 'content-type': 'application/json' }, body: JSON.stringify({ query }) }); out[name] = (await r.text()).slice(0, 700); };
const id = '3012955';
for (const [n, f] of Object.entries({ tId: 'teams { id }', tName: 'teams { name }', tWon: 'teams { won }', tScore: 'teams { score }', games: 'games { id finished }', gTeams: 'games { teams { id won } }', tPlayers: 'teams { players { id name } }', pStats: 'teams { players { kills deaths killAssistsGiven } }', started: 'started startedAt updatedAt', format: 'format' }))
  await q(n, `{ seriesState(id: "${id}") { ${f} } }`);
await q('intro', '{ __type(name: "SeriesState") { fields { name } } }');
writeFileSync('probe2.json', JSON.stringify(out, null, 2));
