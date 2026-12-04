// The competitions M/KE covers, and what each hub page shows.
// Fill in `schedule` and `standings` as Riot publishes them; empty lists show a friendly note.
// Only put a `start` date here once it's officially confirmed.

// One match. `at` is the start time as an ISO string with offset, e.g. '2027-01-17T18:00:00+01:00'.
// Team names as short codes (G2, FNC); logos optional (paths in public/).
export type Match = { at: string; a: string; b: string; aLogo?: string; bLogo?: string; format?: string };
export type Standing = { team: string; w: number; l: number };
export type Team = { name: string; short: string };

export type League = {
  slug: string;          // URL: /lec/
  name: string;          // LEC
  full: string;          // League of Legends EMEA Championship
  badge: string;         // region shown in the slanted badge (fallback if no logo)
  logo?: string;         // official logo in public/leagues/, shown in the Leagues panel
  mono?: boolean;        // white-only logo: shown dark in light mode
  status: string;        // one line under the name in the Leagues panel
  edition?: string;      // this season's event name, if it differs (hub page title)
  location?: string;     // host city or country (international events), shown on the hub page
  blurb: string;         // standfirst on the hub page
  start?: Date;          // confirmed start, drives the countdown
  season?: string;       // current split or stage name: 'Winter' -> "LEC Winter"
  venue?: string;        // where regional matches are played, e.g. 'Berlin'
  facts?: string[];      // short confirmed format facts for Next up, e.g. '10 teams'
  arena?: string;        // full venue name, e.g. 'Riot Games Arena, Berlin'
  watch?: string;        // where to watch, e.g. 'Twitch · YouTube · lolesports.com'
  teams?: Team[];        // this season's teams; the Standings table starts them all at 0–0
  schedule: Match[];
  standings: Standing[];
};

export const LEAGUES: League[] = [
  {
    slug: 'lec', logo: '/leagues/lec.webp', mono: true, name: 'LEC', full: 'League of Legends EMEA Championship', badge: 'EMEA',
    status: 'Winter · from 15 January',
    season: 'Winter', venue: 'Berlin', arena: 'Riot Games Arena, Berlin', watch: 'Twitch · YouTube · lolesports.com',
    blurb: 'News, interviews and analysis from Europe\'s top league, starting with the 2027 Winter Split.',
    start: new Date('2027-01-15T00:00:00+01:00'),
    teams: [{ name: 'G2 Esports', short: 'G2' }, { name: 'Fnatic', short: 'FNC' }, { name: 'Karmine Corp', short: 'KC' }, { name: 'Movistar KOI', short: 'MKOI' }, { name: 'GIANTX', short: 'GX' }, { name: 'Team Vitality', short: 'VIT' }, { name: 'Team Heretics', short: 'TH' }, { name: 'SK Gaming', short: 'SK' }, { name: 'Natus Vincere', short: 'NAVI' }, { name: 'Shifters', short: 'SHFT' }],
    schedule: [], standings: [],
  },
  {
    slug: 'lck', logo: '/leagues/lck.webp', mono: true, name: 'LCK', full: 'League of Legends Champions Korea', badge: 'KR',
    status: '2027 season · dates TBA',
    blurb: 'The biggest stories from Korea\'s top league.',
    teams: [{ name: 'T1', short: 'T1' }, { name: 'Gen.G', short: 'GEN' }, { name: 'Hanwha Life Esports', short: 'HLE' }, { name: 'Dplus KIA', short: 'DK' }, { name: 'KT Rolster', short: 'KT' }, { name: 'Nongshim RedForce', short: 'NS' }, { name: 'BNK FEARX', short: 'BFX' }, { name: 'DN SOOPers', short: 'DNS' }, { name: 'Kiwoom DRX', short: 'DRX' }, { name: 'HANJIN BRION', short: 'BRO' }],
    schedule: [], standings: [],
  },
  {
    slug: 'lpl', logo: '/leagues/lpl.webp', name: 'LPL', full: 'League of Legends Pro League', badge: 'CN',
    status: '2027 season · dates TBA',
    blurb: 'The biggest stories from China\'s top league.',
    teams: [{ name: 'Anyone\'s Legend', short: 'AL' }, { name: 'Bilibili Gaming', short: 'BLG' }, { name: 'Edward Gaming', short: 'EDG' }, { name: 'Invictus Gaming', short: 'IG' }, { name: 'JD Gaming', short: 'JDG' }, { name: 'LGD Gaming', short: 'LGD' }, { name: 'LNG Esports', short: 'LNG' }, { name: 'Ninjas in Pyjamas', short: 'NIP' }, { name: 'Oh My God', short: 'OMG' }, { name: 'Team WE', short: 'WE' }, { name: 'ThunderTalk Gaming', short: 'TT' }, { name: 'Top Esports', short: 'TES' }, { name: 'Trace Esports', short: 'TE' }, { name: 'Ultra Prime', short: 'UP' }, { name: 'Weibo Gaming', short: 'WBG' }, { name: 'Xi Lai Gaming', short: 'XLG' }],
    schedule: [], standings: [],
  },
  {
    slug: 'lcs', logo: '/leagues/lcs.webp', mono: true, name: 'LCS', full: 'League Championship Series', badge: 'NA',
    status: '2027 season · dates TBA',
    blurb: 'The biggest stories from North America\'s top league.',
    teams: [{ name: 'Cloud9', short: 'C9' }, { name: 'Disguised', short: 'DSG' }, { name: 'FlyQuest', short: 'FLY' }, { name: 'LYON', short: 'LYON' }, { name: 'OpTic Gaming', short: 'OPT' }, { name: 'Sentinels', short: 'SEN' }, { name: 'Shopify Rebellion', short: 'SR' }, { name: 'Team Liquid', short: 'TL' }],
    schedule: [], standings: [],
  },
  {
    slug: 'first-stand', logo: '/leagues/first-stand.webp', name: 'First Stand', full: 'First Stand', edition: 'First Stand: All\u00a0In', badge: 'INT',
    status: '2027 · dates TBA',
    location: 'China',
    blurb: 'Riot\'s first international event of the year.',
    schedule: [], standings: [],
  },
  {
    slug: 'msi', logo: '/leagues/msi.webp', name: 'MSI', full: 'Mid-Season Invitational', badge: 'INT',
    status: '2027 · dates TBA',
    location: 'Valencia, Spain',
    blurb: 'The mid-season clash of the world\'s best teams.',
    schedule: [], standings: [],
  },
  {
    slug: 'worlds', logo: '/leagues/worlds.webp', mono: true, name: 'Worlds', full: 'League of Legends World Championship', badge: 'INT',
    status: '2027 · dates TBA',
    location: 'Nagoya, Japan & Seoul, South Korea',
    blurb: 'The biggest event of the year.',
    schedule: [], standings: [],
  },
];

export const leagueBySlug = (slug: string) => LEAGUES.find((l) => l.slug === slug);
export const leagueByName = (name: string) => LEAGUES.find((l) => l.name === name);
