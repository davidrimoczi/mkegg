// Official match data from GRID Open Access, saved by scripts/grid-fetch.mjs before each build.
export type GridTeam = { id: string; name: string; short: string | null; logo: string | null; logoFile?: string | null; score: number | null; won: boolean | null };
export type GridMatch = { id: string; start: string; stage: string; format: string | null; finished: boolean; teams: GridTeam[] };
export type GridEvent = { event: string; source: string; updated: string; matches: GridMatch[] };

const files = import.meta.glob<GridEvent>('../data/grid/*.json', { eager: true, import: 'default' });
export const gridEvent = (name: string): GridEvent | undefined => files[`../data/grid/${name}.json`];

export type SwissRow = { team: GridTeam; wins: number; losses: number; status: 'Qualified' | 'Eliminated' | null };
/** Swiss-stage table: series wins and losses; 3 wins qualifies, 3 losses eliminates. */
export function swissTable(e: GridEvent): SwissRow[] {
  const rows = new Map<string, SwissRow>();
  for (const m of e.matches.filter((x) => x.stage === 'Swiss' && x.finished)) {
    for (const t of m.teams) {
      const r = rows.get(t.id) ?? { team: t, wins: 0, losses: 0, status: null };
      if (t.won) r.wins++; else r.losses++;
      rows.set(t.id, r);
    }
  }
  return [...rows.values()]
    .map((r) => ({ ...r, status: r.wins >= 3 ? 'Qualified' as const : r.losses >= 3 ? 'Eliminated' as const : null }))
    .sort((a, b) => b.wins - a.wins || a.losses - b.losses || a.team.name.localeCompare(b.team.name));
}

const winner = (m: GridMatch) => m.teams.find((t) => t.won)?.id;
const loser = (m: GridMatch) => m.teams.find((t) => t.won === false)?.id;
const has = (m: GridMatch, id?: string) => !!id && m.teams.some((t) => t.id === id);
const byDate = (a: GridMatch, b: GridMatch) => a.start.localeCompare(b.start);

/** 8-team knockout tree: quarter-finals ordered to feed the semi-finals they lead into. */
export function knockoutTree(e: GridEvent) {
  const ko = e.matches.filter((x) => x.stage === 'Knockouts').sort(byDate);
  if (ko.length !== 7) return null;
  const [final] = ko.slice(6);
  const sf = ko.slice(4, 6);
  const qf = sf.flatMap((s) => ko.slice(0, 4).filter((q) => has(s, winner(q))));
  if (qf.length !== 4) return null;
  return { qf, sf, final };
}

/** 4-team double-elimination play-in, worked out from who played whom. */
export function playinTree(e: GridEvent) {
  const pi = e.matches.filter((x) => x.stage === 'Play-Ins').sort(byDate);
  if (pi.length !== 6) return null;
  const ur1 = pi.slice(0, 2);
  const rest = pi.slice(2);
  const uf = rest.find((m) => ur1.every((r) => has(m, winner(r))));
  const lr1 = rest.find((m) => ur1.every((r) => has(m, loser(r))));
  if (!uf || !lr1) return null;
  const lf = rest.find((m) => m !== uf && m !== lr1 && has(m, loser(uf)) && has(m, winner(lr1)));
  const final = lf && rest.find((m) => has(m, winner(uf)) && has(m, winner(lf)) && m !== uf);
  if (!lf || !final) return null;
  return { ur1, uf, lr1, lf, final };
}

/** Swiss teams grouped by final record (3–0, 3–1 ... 0–3). */
export function swissPools(e: GridEvent) {
  const pools = new Map<string, SwissRow[]>();
  for (const r of swissTable(e)) {
    const k = `${r.wins}–${r.losses}`;
    pools.set(k, [...(pools.get(k) ?? []), r]);
  }
  return [...pools.entries()].map(([record, rows]) => ({ record, rows, status: rows[0].status }));
}

/** Play-in teams that went on to the Swiss stage. */
export const advanced = (e: GridEvent, stage: string, next: string) => {
  const later = new Set(e.matches.filter((m) => m.stage === next).flatMap((m) => m.teams.map((t) => t.id)));
  const seen = new Map<string, GridTeam>();
  for (const m of e.matches.filter((x) => x.stage === stage)) for (const t of m.teams) if (later.has(t.id)) seen.set(t.id, t);
  return [...seen.values()];
};

export const dateRange = (e: GridEvent) => {
  const d = e.matches.map((m) => m.start).sort();
  const f = (iso: string, y = false) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(y ? { year: 'numeric' } : {}), timeZone: 'Europe/Budapest' });
  return d.length ? `${f(d[0])} – ${f(d[d.length - 1], true)}` : '';
};

/** Our saved copy of a team's logo (falls back to nothing, never to GRID's server). */
export const logoSrc = (t: GridTeam) => (t.logoFile ? `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${t.logoFile}` : null);

/** Our saved copy of a team's logo by team name (or short code), from scripts/grid-team-logos.mjs. */
const teamFiles = import.meta.glob<Record<string, { file: string }>>('../data/grid/team-logos.json', { eager: true, import: 'default' });
const TEAM_LOGOS = Object.values(teamFiles)[0] ?? {};
export const teamLogo = (nameOrShort: string): string | null => {
  const hit = TEAM_LOGOS[nameOrShort] ?? Object.entries(TEAM_LOGOS).find(([n, v]) => v.file.split('/').pop()!.split('.')[0] === nameOrShort.toLowerCase())?.[1];
  return hit ? `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${hit.file}` : null;
};
