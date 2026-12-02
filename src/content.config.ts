import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { toBudapestDate } from './lib/dates';

// Every article is one Markdown file in src/content/articles/.
// The Pages CMS editor (.pages.yml) writes the same fields.
const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    standfirst: z.string(),
    // What kind of story it is
    kind: z.enum(['News', 'Feature', 'Interview', 'Analysis', 'Opinion']),
    // How solid the reporting is (M/KE editorial standards)
    // News status: how solid the reporting is. Shown on News only; 'None' (or empty) = no status.
    // Old 'Opinion' labels are read as None (Opinion is a kind of story, not a status).
    label: z.preprocess((v) => (v === 'Opinion' ? 'None' : v), z.enum(['None', 'Official', 'Confirmed', 'Report', 'Rumour']).optional().nullable())
      .transform((v) => (v && v !== 'None' ? v : undefined)),
    league: z.enum(['LEC', 'LCK', 'LPL', 'LCS', 'First Stand', 'MSI', 'Worlds', 'Other']).default('LEC'),
    author: z.string().default('Damilosk'),
    date: z.preprocess(toBudapestDate, z.date()),
    // Set only when a story changes meaningfully after publishing (shown as "Updated").
    updated: z.preprocess((v) => (v === '' || v == null ? undefined : toBudapestDate(v)), z.date().optional()),
    // A correction note, shown in a dated box at the end of the article (see /standards/).
    correction: z.string().nullable().optional(),
    correctionDate: z.preprocess((v) => (v === '' || v == null ? undefined : toBudapestDate(v)), z.date().optional()),
    readTime: z.number().int().positive().optional(),
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    imageCredit: z.string().optional(),
    // Where the photo's subject is, so crops and the title overlay don't cut it off.
    imageFocus: z.enum(['Centre', 'Top', 'Upper', 'Lower', 'Bottom', 'Left', 'Right']).optional().nullable(),
    // Free tags, e.g. ['LEC', 'Carzzy', 'Movistar KOI']. Each becomes a clickable page.
    tags: z.array(z.string()).nullable().optional().transform((t) => (t ?? []).map((x) => x.trim()).filter(Boolean)),
    featured: z.boolean().default(false),
    // Roster cards: typed straight into the article in the editor. Each one is placed
    // where the text has a line saying [roster], or after the second paragraph.
    rosters: z.array(z.object({
      team: z.string(),
      subtitle: z.string().nullable().optional(),
      logo: z.string().nullable().optional(),
      logoWhite: z.boolean().nullable().optional(),
      players: z.array(z.object({
        role: z.string().nullable().optional(),
        name: z.string(),
        realName: z.string().nullable().optional(),
        photo: z.string().nullable().optional(),
        tag: z.string().nullable().optional(),
        gold: z.boolean().nullable().optional(),
      })).nullable().optional().transform((p) => p ?? []),
      footLabel: z.string().nullable().optional(),
      footText: z.string().nullable().optional(),
    })).nullable().optional().transform((r) => r ?? []),
    draft: z.boolean().default(false),
  }),
});

export const collections = { articles };
