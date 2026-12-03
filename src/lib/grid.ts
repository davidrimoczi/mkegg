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

/** Knockout bracket: series in date order become quarter-finals, semi-finals and the final. */
export function bracket(e: GridEvent) {
  const ko = e.matches.filter((x) => x.stage === 'Knockouts').sort((a, b) => a.start.localeCompare(b.start));
  const rounds = ko.length >= 7 ? [{ name: 'Quarter-finals', m: ko.slice(0, 4) }, { name: 'Semi-finals', m: ko.slice(4, 6) }, { name: 'Final', m: ko.slice(6, 7) }] : [{ name: 'Knockouts', m: ko }];
  return rounds;
}
export const champion = (e: GridEvent) => {
  const final = e.matches.filter((x) => x.stage === 'Knockouts').sort((a, b) => b.start.localeCompare(a.start))[0];
  return final?.finished ? final.teams.find((t) => t.won) : undefined;
};

/** Our saved copy of a team's logo (falls back to nothing, never to GRID's server). */
export const logoSrc = (t: GridTeam) => (t.logoFile ? `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${t.logoFile}` : null);
