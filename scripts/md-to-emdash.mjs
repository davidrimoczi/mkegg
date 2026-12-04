// One-off migration: turns the old Markdown articles (Pages CMS) into an EmDash seed file.
// Usage: node scripts/md-to-emdash.mjs <articles dir> <media dir> <out dir> [--publish]
// Writes <out>/import.json plus <out>/media/* (photos the articles use). Apply with:
//   npx emdash seed <out>/import.json   (local)  or  emdash site import (deployed)
import { readFileSync, readdirSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { marked } from 'marked';

const [, , ARTICLES, MEDIA, OUT, flag] = process.argv;
const publishAll = flag === '--publish';
mkdirSync(join(OUT, 'media'), { recursive: true });
let k = 0;
const key = () => `k${(k++).toString(36)}`;

// Media: copy the file next to the seed and reference it as $media.file.
const media = (src, alt) => {
  if (!src || !src.startsWith('/media/')) return undefined;
  const name = src.slice('/media/'.length);
  const from = join(MEDIA, name);
  if (!existsSync(from)) return undefined;
  copyFileSync(from, join(OUT, 'media', name));
  return { $media: { file: `media/${name}`, alt: alt ?? undefined, filename: name } };
};

// Inline Markdown tokens -> Portable Text spans (+ link mark definitions).
function spans(tokens, marks = [], defs = []) {
  const out = [];
  for (const t of tokens ?? []) {
    if (t.type === 'text' && t.tokens) out.push(...spans(t.tokens, marks, defs).children);
    else if (t.type === 'text' || t.type === 'escape') out.push({ _type: 'span', _key: key(), text: t.text.replace(/\\([\[\]])/g, '$1'), marks });
    else if (t.type === 'strong') out.push(...spans(t.tokens, [...marks, 'strong'], defs).children);
    else if (t.type === 'em') out.push(...spans(t.tokens, [...marks, 'em'], defs).children);
    else if (t.type === 'codespan') out.push({ _type: 'span', _key: key(), text: t.text, marks: [...marks, 'code'] });
    else if (t.type === 'link') { const id = key(); defs.push({ _type: 'link', _key: id, href: t.href }); out.push(...spans(t.tokens, [...marks, id], defs).children); }
    else if (t.type === 'br') out.push({ _type: 'span', _key: key(), text: '\n', marks });
    else if (t.raw) out.push({ _type: 'span', _key: key(), text: t.raw, marks });
  }
  return { children: out, defs };
}
const block = (style, inline, extra = {}) => { const { children, defs } = spans(inline); return { _type: 'block', _key: key(), style, markDefs: defs, children: children.length ? children : [{ _type: 'span', _key: key(), text: '', marks: [] }], ...extra }; };

function toPortableText(md) {
  const out = [];
  for (const t of marked.lexer(md)) {
    if (t.type === 'paragraph') out.push(block('normal', t.tokens));
    else if (t.type === 'heading') out.push(block(t.depth <= 2 ? 'h2' : t.depth === 3 ? 'h3' : 'h4', t.tokens));
    else if (t.type === 'blockquote') for (const p of t.tokens) if (p.tokens) out.push(block('blockquote', p.tokens));
    else if (t.type === 'list') for (const it of t.items) out.push(block('normal', it.tokens?.[0]?.tokens ?? [{ type: 'text', text: it.text }], { listItem: t.ordered ? 'number' : 'bullet', level: 1 }));
    else if (t.type === 'hr' || t.type === 'space') continue;
    else if (t.raw?.trim()) out.push(block('normal', [{ type: 'text', text: t.raw.trim() }]));
  }
  return out;
}

const posts = [];
const tags = new Map();
for (const f of readdirSync(ARTICLES).filter((x) => x.endsWith('.md')).sort()) {
  const raw = readFileSync(join(ARTICLES, f), 'utf8').replace(/\r\n/g, '\n'); // Windows line endings
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const fm = parseYaml(m[1]) ?? {};
  const slug = basename(f, '.md');
  for (const t of fm.tags ?? []) tags.set(String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-'), String(t));
  const iso = (v) => (v ? new Date(String(v).length <= 16 ? `${v}:00+01:00` : v).toISOString() : undefined);
  posts.push({
    id: slug,
    slug,
    status: publishAll || !fm.draft ? 'published' : 'draft',
    data: {
      title: fm.title,
      standfirst: fm.standfirst ?? '',
      kind: fm.kind ?? 'News',
      label: fm.label && fm.label !== 'Opinion' ? fm.label : 'None',
      league: fm.league ?? 'LEC',
      featured: !!fm.featured,
      image: media(fm.image, fm.imageAlt),
      image_credit: fm.imageCredit ?? undefined,
      content: toPortableText(m[2] ?? ''),
      rosters: (fm.rosters ?? []).map((r) => ({
        _type: 'roster', _version: 1, _key: key(),
        team: r.team, subtitle: r.subtitle ?? undefined, logo: media(r.logo), logo_white: !!r.logoWhite,
        players: (r.players ?? []).map((p) => ({ role: p.role ?? undefined, name: p.name, real_name: p.realName ?? undefined, photo: media(p.photo, p.name), tag: p.tag ?? undefined, gold: !!p.gold })),
        foot_label: r.footLabel ?? undefined, foot_text: r.footText ?? undefined,
      })),
      read_time: fm.readTime ?? undefined,
      date: iso(fm.date),
      updated: iso(fm.updated),
      correction: fm.correction ?? undefined,
      correction_date: iso(fm.correctionDate),
    },
    taxonomies: fm.tags?.length ? { tag: fm.tags.map((t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-')) } : undefined,
    bylines: [{ byline: 'damilosk' }],
  });
}
const seed = {
  version: '1',
  meta: { name: 'M/KE article import', description: `Imported from Markdown on ${new Date().toISOString().slice(0, 10)}` },
  taxonomies: tags.size ? [{ name: 'tag', label: 'Tags', labelSingular: 'Tag', hierarchical: false, collections: ['articles'], terms: [...tags].map(([slug, label]) => ({ slug, label })) }] : undefined,
  bylines: [{ id: 'damilosk', slug: 'damilosk', displayName: 'Damilosk' }],
  content: { articles: posts },
};
writeFileSync(join(OUT, 'import.json'), JSON.stringify(seed, null, 2));
console.log(`${posts.length} articles, ${readdirSync(join(OUT, 'media')).length} media files -> ${OUT}`);
