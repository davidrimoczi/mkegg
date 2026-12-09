# M/KE website (mkegg.com)

M/KE (pronounced "Mike") is an independent, English-language esports media brand, starting with League of Legends. Positioning: premium editorial media (think The Athletic, The Verge), not a gaming team. Tagline: "Beyond the game." Owner: David. He calls Claude "Mike" on this project.

## Hosting (from December 2026)

- Cloudflare Workers + EmDash CMS, built from the `emdash` branch of `davidrimoczi/mkegg`: Worker `mkegg-preprod` (preprod.mkegg.com, behind Cloudflare Access) and later `mkegg` (production, `wrangler deploy --env production`). DNS for mkegg.com is on Cloudflare (moved 4 Dec 2026; email records unchanged).
- Content lives in EmDash (D1 database, R2 media), edited at `/_emdash/admin`. Content model: `seed/seed.json`.

## Repositories

| Repo / branch | What it is |
|---|---|
| `davidrimoczi/mkegg` `main` | The **live** Coming Soon page on mkegg.com (plain `index.html`, GitHub Pages, `CNAME`). Don't change it unless asked. |
| `davidrimoczi/mkegg` `site-v2` | **Source of the new site** (Astro + Pages CMS). Code changes go here first. |
| `davidrimoczi/mkegg-preview` `main` | Pre-production copy → https://davidrimoczi.github.io/mkegg-preview (drafts visible, noindex, red "Preview · not live" tag). Deploys automatically on push via `.github/workflows/deploy.yml`. |

- Sync code changes from `site-v2` into the preview **without touching** `src/content/articles/` or `src/assets/media/`. Those are written by David in the Pages CMS editor on the preview.
- One workflow file serves both repos; `SITE_URL`, `BASE_PATH` and `PUBLIC_PREVIEW` switch on the repo name.
- Run locally: `npm install`, `npm run dev`. Build: `npm run build`.

## Where things live

- Articles: `src/content/articles/*.md` (schema in `src/content.config.ts`, editor fields in `.pages.yml`).
- Photos: `src/assets/media` (served as `/media/...`, auto-converted to WebP). Every photo needs a photo credit.
- Logo: `src/components/Wordmark.astro`. Colours and type: `src/styles/global.css`.
- League data (hubs, schedules, countdowns): `src/data/leagues.ts`. Authors: `src/data/authors.ts`.
- League pages (`/lec/` etc.) have two in-page tabs: News and Standings & Schedule (`#tables`). Standings: `teams` at 0–0 until results arrive; schedule grouped as "LEC Winter · Week 1 Day 1" (weeks from the first match). Matches in `schedule` use `at` (ISO time with offset); Next up (`NextUp.astro`) picks the next matchday in the browser and shows Live now for 90 minutes after a match starts.
- Header: Next up tracker on the left (`src/components/HeaderTracker.astro`; LEC by default, the arrow lists LEC/LCK/LPL/LCS, pick kept in localStorage `mke-tracker`), wordmark in the centre, search · theme · ☰ menu (News, Interviews, About, Editorial standards) on the right. On phones the tracker is a strip under the header.
- Team logos: `public/teams/<code>.webp`, mapped by team name in `src/data/grid/team-logos.json` (from GRID via `scripts/grid-team-logos.mjs`). Missing ones show the team code.
- `legacy-coming-soon/`: the original Coming Soon page, for reference.

## Brand rules (don't change without asking David)

- Name is always **M/KE**. The diagonal slash is essential.
- **Never redraw, approximate or restyle the logo.** Use the supplied artwork only. The slash is always the gold-to-bronze gradient `#D4AF37 → #AD8D35 → #8A6F34`. Keep the wordmark's transparent background.
- Palette: Obsidian `#0B0B0B`, Bone `#F5F1E6`, Gold `#D4AF37`, Bronze `#8A6F34`, Graphite `#2A2A2A`. Live Red `#E5484D` only for things that are live. Never put gold text on Bone; use `#6B5524` instead.
- Font: Inter Tight for everything.
- Gradients: only the seven tokens at the top of `global.css` (`--grad-gold-metal` for the one primary button, `--grad-scrim` behind text on photos, `--grad-league-glow` on league heroes, `--grad-edge-gold` on the Next up card, `--grad-shimmer` while photos load, `--grad-scroll-fade` on horizontal scrollers, `--grad-search-spot` behind the search window). No gradients on text, tags, cards or backgrounds. The logo's gold slash keeps its gradient (brand rule above). Theme switches instantly, no fade.
- Full wordmark in headers and footers; the standalone M/ for favicons and app icons.

## Editorial conventions on the site

- News statuses (news only): None / Official / Confirmed / Report / Rumour, shown with an icon, never brand gold: Confirmed is green (`--ok`), the rest neutral. Interviews, features, analysis and opinion carry no status; they're labelled by kind. Definitions live on /standards/#statuses.
- Search is Pagefind, built after Astro (`npm run build` runs both); only article pages are indexed.
- Byline: **Damilosk** (author page `/authors/damilosk/`).
- Riot's 2027 overhaul is "League Next", not "League 2".
- "Featured" = the editor's Featured tick; the newest featured article leads the homepage.

## Working rules

- **Launch is Wednesday 16 December 2026** (moved forward from 4 January 2027 for visibility before the LEC starts on 15 January). Launch checklist: the "M/KE launch tracker" Sheet in claude.ai.
- **The site is frozen for fine-tuning until launch.** Before any non-essential change, ask David whether it's worth doing now or can wait. Exceptions: anything broken, and the launch blockers (lolesports data feed, launch switch, Search Console).
- **Never touch DNS records for Google Workspace email** (MX, SPF, DKIM, DMARC) when changing hosting.
- Keep `email-logo.png` at the site root of mkegg.com; email signatures load it from there.
- These repos are public: don't commit secrets, private notes or business plans.

## Planned

- December: move hosting to Cloudflare Pages (test on a pages.dev copy first) and make both repos private. Pages CMS stays the editor.
- December: standings for LEC, LCK, LPL and LCS from GRID Open Access (Riot's official data; key in the `GRID_API_KEY` repo secret, never in code). No live scores. Scheduled GitHub Action; keep last good data on failure; manual edits win. The lolesports feed fills in the schedule.
- After launch: team pages and player profiles from GRID (photos and bios from the editor).
- Launch switch (16 December): point mkegg.com and www at the `mkegg` Worker (website records only, never the email ones), keep `email-logo.png` at the site root, submit the sitemap in Search Console. Real articles are written straight into production (cms.mkegg.com); the samples live only on preprod.

Business strategy, the decisions log and the backlog live outside these repos (claude.ai Project "M/KE" and the Notion "M/KE HQ").
