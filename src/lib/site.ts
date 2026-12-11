import { getEmDashCollection, getEmDashEntry, type PortableTextBlock } from 'emdash';
import type { RosterCard } from './roster';
import type { MatchBlock } from './match';
import { imageUrl, focus, type EmImage } from './emdash-media';

// Articles come from EmDash (the CMS). They're mapped to the same shape the pages used
// with the old Markdown files, so templates read a.id (the slug) and a.data.* as before.
export type Article = {
  id: string;
  entryId: string;
  content: PortableTextBlock[];
  data: {
    title: string;
    standfirst: string;
    kind: 'News' | 'Feature' | 'Interview' | 'Analysis' | 'Opinion';
    label?: 'Official' | 'Confirmed' | 'Report' | 'Rumour';
    league: 'LEC' | 'LCK' | 'LPL' | 'LCS' | 'First Stand' | 'MSI' | 'Worlds' | 'Other';
    author: string;
    date: Date;
    updated?: Date;
    correction?: string | null;
    correctionDate?: Date;
    readTime?: number;
    image?: string;
    imageAlt?: string;
    imageCredit?: string;
    imageFocus?: string | null;
    tags: string[];
    featured: boolean;
    rosters: RosterCard[];
    matches: MatchBlock[];
    draft: boolean;
  };
};

/** Link to a page on this site, working on both mkegg.com and the preview URL. */
export const url = (path = '/') => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${path.startsWith('/') ? path : '/' + path}`;
};

export const IS_PREVIEW = import.meta.env.PUBLIC_PREVIEW === 'true';
/** The public site's hostnames. Anything else (preprod, cms, workers.dev) is kept out of search engines. */
export const isPublicHost = (host: string) => host === 'mkegg.com' || host === 'www.mkegg.com';

export const LAUNCH = new Date('2027-01-03T23:00:00Z'); // 4 Jan 2027, 00:00 CET
export const LEC_WINTER_START = new Date('2027-01-15T00:00:00+01:00');

const asDate = (v: unknown) => (v ? new Date(v as string) : undefined);
// Words per minute for the automatic read time (when the editor leaves it empty).
const wordsIn = (blocks: PortableTextBlock[] = []) => blocks.reduce((n, b: any) => n + (b.children ?? []).reduce((m: number, c: any) => m + String(c.text ?? '').split(/\s+/).filter(Boolean).length, 0), 0);

function toArticle(e: any): Article {
  const d = e.data ?? {};
  const content: PortableTextBlock[] = d.content ?? [];
  const label = d.kind === 'News' && d.label && d.label !== 'None' ? d.label : undefined;
  const rosters: RosterCard[] = (Array.isArray(d.rosters) ? d.rosters : [])
    .filter((b: any) => (b._type ?? b.type ?? 'roster') === 'roster')
    .map((b: any) => {
      const v = b.data ?? b;
      return {
        team: v.team ?? '', subtitle: v.subtitle ?? null, logo: imageUrl(v.logo as EmImage) ?? null, logoWhite: !!v.logo_white,
        players: (v.players ?? []).map((p: any) => ({ role: p.role ?? null, name: p.name ?? '', realName: p.real_name ?? null, photo: imageUrl(p.photo as EmImage) ?? null, tag: p.tag ?? null, gold: !!p.gold })),
        footLabel: v.foot_label ?? null, footText: v.foot_text ?? null,
      };
    });
  const matches: MatchBlock[] = (Array.isArray(d.matches) ? d.matches : [])
    .filter((b: any) => (b._type ?? b.type ?? 'match') === 'match')
    .map((b: any) => { const v = b.data ?? b; return { league: v.league ?? null, teamA: v.team_a ?? null, teamB: v.team_b ?? null, label: v.label ?? null, when: v.when ?? null }; });
  return {
    id: e.id,
    entryId: d.id ?? e.id,
    content,
    data: {
      title: d.title ?? '',
      standfirst: d.standfirst ?? '',
      kind: d.kind ?? 'News',
      label,
      league: d.league ?? 'LEC',
      author: d.bylines?.[0]?.byline?.displayName ?? d.byline?.displayName ?? 'Damilosk',
      date: asDate(d.date) ?? asDate(d.publishedAt) ?? asDate(d.createdAt) ?? new Date(),
      updated: asDate(d.updated),
      correction: d.correction ?? null,
      correctionDate: asDate(d.correction_date),
      readTime: d.read_time ?? Math.max(1, Math.round(wordsIn(content) / 230)),
      image: imageUrl(d.image as EmImage),
      imageAlt: (d.image as EmImage)?.alt ?? undefined,
      imageCredit: d.image_credit ?? undefined,
      imageFocus: focus(d.image as EmImage) ?? null,
      tags: (d.terms?.tag ?? []).map((t: any) => t.label ?? t.slug),
      featured: !!d.featured,
      rosters,
      matches,
      draft: e.status === 'draft' || d.status === 'draft',
    },
  };
}

// One fetch serves every component on a page (layout, search, sections); refreshed after a few seconds.
let cache: { at: number; list: Promise<Article[]> } | undefined;

/** Published articles, newest first. */
export async function articles(): Promise<Article[]> {
  if (cache && Date.now() - cache.at < 5000) return cache.list;
  const list = (async () => {
    const out: Article[] = [];
    let cursor: string | undefined;
    do {
      const res: any = await getEmDashCollection('articles' as any, { orderBy: { published_at: 'desc' }, limit: 100, ...(cursor ? { cursor } : {}) } as any);
      if (res.error) throw res.error;
      out.push(...(res.entries ?? []).map(toArticle));
      cursor = res.nextCursor;
    } while (cursor && out.length < 2000);
    return out.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
  })();
  cache = { at: Date.now(), list };
  return list;
}

/** One article by slug (or undefined). With a valid preview link (?_preview=…) this also returns drafts. */
export async function articleBySlug(slug: string): Promise<Article | undefined> {
  const res: any = await getEmDashEntry('articles' as any, slug);
  if (res?.entry) return toArticle(res.entry);
  return (await articles()).find((a) => a.id === slug);
}

export const articleUrl = (a: Article) => url(`/articles/${a.id}/`);

/** URL-safe version of a tag: "Movistar KOI" -> "movistar-koi". */
export const tagSlug = (t: string) =>
  t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tag';
export const tagUrl = (t: string) => url(`/tags/${tagSlug(t)}/`);

/** Every tag in use: its display name (first spelling seen), slug and articles, most used first. */
export async function allTags() {
  const map = new Map<string, { name: string; slug: string; items: Article[] }>();
  for (const a of await articles()) {
    for (const t of a.data.tags) {
      const slug = tagSlug(t);
      if (!map.has(slug)) map.set(slug, { name: t, slug, items: [] });
      const e = map.get(slug)!;
      if (!e.items.includes(a)) e.items.push(a);
    }
  }
  return [...map.values()].sort((x, y) => y.items.length - x.items.length || x.name.localeCompare(y.name));
}

export function fmtDate(d: Date) {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Budapest' });
}

/** Short date for lists, e.g. "22 Nov". The site is static, so no "2h ago". */
export function ago(d: Date) {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/Budapest' });
}

/** How a tag reads on the page: short team/league codes in capitals (mkoi → MKOI), others capitalised. */
export const tagLabel = (t: string) => (/^[a-z0-9]{2,5}$/i.test(t) ? t.toUpperCase() : t.replace(/(^|\s)\S/g, (c) => c.toUpperCase()));
