// Match tracker shown inside an article (design 4, "head-to-head").
// In the editor David only picks: a league, team A and team B from dropdowns, and types a label.
// Names, logos, standings and the start time come from src/data/leagues.ts and the team-logo map.
import { LEAGUES, type League, type Team } from '../data/leagues';
import { teamLogo } from './grid';
import WHITE from '../data/grid/white-logos.json';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Regions whose teams appear in the editor's team dropdowns. */
const REGIONS = ['lec', 'lck', 'lpl', 'lcs'];
/** Dropdown values: "LEC · G2 Esports". Keep in step with the "match" block type (scripts/emdash-schema.mjs). */
export const TEAM_OPTIONS = LEAGUES.filter((l) => REGIONS.includes(l.slug)).flatMap((l) => (l.teams ?? []).map((t) => `${l.name} · ${t.name}`));
export const LEAGUE_OPTIONS = LEAGUES.map((l) => l.name);

export type MatchBlock = { league?: string | null; teamA?: string | null; teamB?: string | null; label?: string | null; when?: string | null };

type Side = { team: Team | null; name: string; short: string; league: League | null; logo: string | null; record: string | null };

function side(opt?: string | null): Side {
  const [lg, ...rest] = (opt ?? '').split(' · ');
  const name = rest.join(' · ').trim() || (opt ?? '').trim();
  const league = LEAGUES.find((l) => l.name === lg?.trim()) ?? null;
  const team = league?.teams?.find((t) => t.name === name) ?? null;
  const short = team?.short ?? name;
  const st = league?.standings.find((s) => s.team === short || s.team === name);
  const record = st ? `${st.w}–${st.l}` : team ? '0–0' : null;
  return { team, name: team?.name ?? name, short, league, logo: teamLogo(team?.name ?? name) ?? teamLogo(short), record };
}

/** The scheduled time for this pairing: the chosen time if given, else the league's next (or latest) meeting. */
function startTime(m: MatchBlock, a: Side, b: Side): string | null {
  if (m.when) return m.when;
  const league = LEAGUES.find((l) => l.name === m.league) ?? a.league;
  const games = (league?.schedule ?? []).filter((g) => (g.a === a.short && g.b === b.short) || (g.a === b.short && g.b === a.short));
  if (!games.length) return null;
  const soon = Date.now() - 3 * 3600e3;
  return (games.find((g) => new Date(g.at).valueOf() >= soon) ?? games[games.length - 1]).at;
}

const cet = (iso: string) => {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Berlin' }).format(d);
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Berlin' }).format(d);
  return { date, time };
};

export function matchHtml(m: MatchBlock, url: (p: string) => string): string {
  const a = side(m.teamA), b = side(m.teamB);
  const league = LEAGUES.find((l) => l.name === m.league) ?? a.league;
  const at = startTime(m, a, b);
  const when = at ? cet(at) : null;
  const team = (s: Side, right: boolean) => {
    const white = s.logo && (WHITE as string[]).includes(s.logo.split('/').pop()!.split('.')[0]);
    const logo = s.logo ? `<img${white ? ' class="mono"' : ''} src="${esc(url(s.logo))}" alt="" width="48" height="48" loading="lazy" decoding="async">` : `<span class="mt-code">${esc(s.short.slice(0, 4))}</span>`;
    const text = `<span class="mt-team-text"><b>${esc(s.name || 'TBA')}</b>${s.record ? `<span class="mt-rec">${esc(s.record)}</span>` : ''}</span>`;
    return `<div class="mt-team${right ? ' right' : ''}"><span class="mt-logo">${logo}</span>${text}</div>`;
  };
  const lgLogo = league?.logo ? `<img class="mt-lg${league.mono ? ' mono' : ''}" src="${esc(url(league.logo))}" alt="${esc(league.name)}" height="16">` : '';
  const label = m.label?.trim() || [league?.name, league?.season].filter(Boolean).join(' ');
  return `<figure class="mt" data-mt${at ? ` data-at="${esc(at)}"` : ''} aria-label="${esc(`${a.name} vs ${b.name}`)}">`
    + `<div class="mt-head">${lgLogo}<span class="mt-label">${esc(label)}</span><span class="mt-state" data-mt-state hidden></span></div>`
    + `<div class="mt-body">${team(a, false)}`
    + `<div class="mt-when">${when ? `<span class="mt-date" data-mt-date>${esc(when.date)}</span><b class="mt-time" data-mt-time>${esc(when.time)}</b>` : '<b class="mt-time">TBA</b>'}</div>`
    + `${team(b, true)}</div></figure>`;
}
