# Backend and Database (Phase 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pages and the public API read published content from D1, with the current content imported.

**Architecture:** Drizzle defines the schema and generates SQL migrations. `createContent(db, now)` stays the only way to read public content, now backed by D1, and serves both Astro pages and Hono routes. Markdown is rendered when content is saved, so visits only read HTML.

**Tech Stack:** D1, drizzle-orm 0.45, drizzle-kit 0.31, Astro 7, Hono 5, Vitest 5.

**Spec:** [2026-12-11-cloudflare-portfolio-cms-design.md](../specs/2026-12-11-cloudflare-portfolio-cms-design.md)

## Global Constraints

- Work in WSL at `~/rahmattomy`, on `cloudflare-cms`. Never push to `main`.
- Staging resources only. Production D1 is Phase 6.
- Public means `status = 'published'` and `published_at <= now`. This filter lives only in the content service.
- All D1 reads happen in page frontmatter, and components receive props. An error inside a child component sends a half-finished page with status 200.
- Dates are stored exactly as `Date.toISOString()` produces them, so text comparison is correct.
- API errors use `{ "error": { "code", "message", "fields?" } }`; API results use `{ "data": ... }`.
- Pages look the same as in Phase 2, except where listed below.
- Out of scope: admin routes and login (Phase 4), R2 and galleries (Phase 5), page caching unless Task 5 shows a need.

### Changes from the spec

| Change | Why |
|---|---|
| `media.path` replaces the R2 key | Existing images are static files. Uploads will use `/media/<key>`, so the path covers both |
| `projects` gains a preview image | Project pages already show an animated preview |
| `experiences` and `profile` also store rendered HTML | Saves CPU on each visit |
| `/hire/` is rendered on request | It shows projects, which now come from D1 |
| Home's skill chips show every skill in D1 | Otherwise skills would be edited in two places |

## Review Focus

1. Draft, scheduled, or draft-project content: absent from pages, API, and sitemap (Tasks 1 to 3).
2. D1 unavailable: full branded error page with status 500, or JSON 500 from the API (Task 3).
3. Importing twice: fails without duplicating or overwriting anything (Task 2).
4. Odd slugs such as `/projects/%27/` or `/api/public/projects/%25`: 404, not 500 (Task 3).
5. Empty tables: friendly empty pages, not errors (Task 3).

## Files

| File | Responsibility |
|---|---|
| `src/server/db/schema.ts` | Drizzle tables |
| `src/server/db/client.ts` | `createDb(d1)` and the `Db` type |
| `src/server/db/test-db.ts` | Temporary migrated D1 for tests |
| `migrations/` | Generated SQL |
| `src/server/services/content.ts` | Public content queries |
| `src/server/content.ts` | Content service for Astro pages |
| `src/server/api/public.ts` | Public API routes |
| `seed/` | Initial content (moved from `src/data/`) and `build-seed.ts` |

---

### Task 1: Schema and content service

**Files:**
- Create: `src/server/db/{schema,client,test-db}.ts`, `drizzle.config.ts`, `migrations/`
- Modify: `wrangler.jsonc`, `package.json`, `src/data/types.ts`
- Rewrite: `src/server/services/content.ts`, `src/server/services/content.test.ts`

**Interfaces:**
- Produces: `createDb(d1: D1Database): Db`; `createTestDb(): Promise<{ d1: D1Database; db: Db; dispose(): Promise<void> }>`; `createContent(db: Db, now: () => Date)`.
- `createContent` keeps its Phase 2 methods and adds `getProfile(): Promise<Profile>`, which throws if there is no profile.
- View types in `types.ts` change as follows. Draft status is never part of a view type.

```ts
export interface Seo { title: string; description: string }
export interface Profile {
	name: string; role: string; biographyHtml: string; image?: string; email: string;
	location: string; resumeUrl?: string; socialLinks: { label: string; href: string }[];
}
// Project: drops status; adds seo: Seo
// CaseStudy: drops status; sections becomes { key: SectionKey; title: string; html: string }[]; adds cover?: string and seo: Seo
// Experience: highlights becomes descriptionHtml: string
// Post: drops status; body becomes html: string; adds seo: Seo
// Seed-only types (Markdown and status) move to seed/types.ts in Task 2
```

- [ ] **Step 1: Commit this plan** as `docs: add phase 3 plan`, then install `drizzle-orm@^0.45.4`, and `drizzle-kit@^0.31.11` as a dev dependency.

- [ ] **Step 2: Define the schema**

Every table except `post_tags` has integer `id`, `created_at`, and `updated_at`, with SQL default `strftime('%Y-%m-%dT%H:%M:%fZ','now')`. JSON columns use Drizzle's `text({ mode: 'json' })`. `?` means nullable.

| Table | Columns |
|---|---|
| `media` | `path` unique, `filename`, `mime_type`, `size`, `width?`, `height?`, `alt` default `''` |
| `categories` | `name`, `slug`, `kind` (`project`/`post`); unique (`kind`, `slug`) |
| `tags` | `name`, `slug` unique |
| `profile` | `id` checked `= 1`, `name`, `role`, `biography`, `biography_html`, `image_id?`, `email`, `location`, `resume_url?`, `social_links` JSON |
| `projects` | `title`, `slug` unique, `subtitle?`, `description`, `year?`, `thumbnail_id?`, `preview_id?`, `category_id?`, `tech` JSON, `live_url?`, `repo_url?`, `featured` boolean, `sort_order`, publishing fields |
| `project_images` | `project_id`, `media_id`, `sort_order` |
| `case_studies` | `project_id` unique, `title`, `slug` unique, `summary`, `cover_id?`, `sections` JSON `{ [key]: { markdown, html } }`, publishing fields |
| `experiences` | `company`, `position`, `employment_type?`, `location`, `start_month`, `end_month?`, `description`, `description_html`, `tech` JSON, `sort_order` |
| `skills` | `name`, `category`, `label?`, `sort_order` |
| `posts` | `title`, `slug` unique, `excerpt`, `markdown`, `html`, `cover_id?`, `category_id?`, `featured` boolean, publishing fields |
| `post_tags` | `post_id`, `tag_id`; primary key on both |

Publishing fields: `status` checked as `draft`/`published`, default `draft`; `published_at?`; `seo_title?`; `seo_description?`; index on (`status`, `published_at`).

Foreign keys: media and category references restrict deletion. `project_images.project_id`, `case_studies.project_id`, and both `post_tags` columns cascade.

- [ ] **Step 3: Generate the migration.** Point drizzle-kit at `migrations/` (dialect `sqlite`) and add script `"db:generate": "drizzle-kit generate"`. In `wrangler.jsonc`, add the binding; the ID is a placeholder until Task 5:

```jsonc
"d1_databases": [{
  "binding": "DB",
  "database_name": "rahmattomy-staging",
  "database_id": "00000000-0000-0000-0000-000000000000",
  "migrations_dir": "migrations"
}]
```

- [ ] **Step 4: Write `createTestDb`** using Wrangler's `getPlatformProxy({ persist: false })`, running each migration file's statements in order. This is real local D1 and needs no test plugin. Share one per test file, and clear tables between tests.

- [ ] **Step 5: Write the failing tests**

Keep every Phase 2 visibility test, now inserting rows, and add:

| Test | Expected |
|---|---|
| Published with no `published_at` | Hidden |
| Project with no images, category, or links | Those fields are `undefined` |
| Empty SEO fields | `seo` falls back to title, and description, summary, or excerpt |
| Filled SEO fields | Used as they are |
| Case study sections stored out of order, one with empty HTML | Spec order; empty one omitted |
| Projects, experience, skills | Follow `sort_order`; skill groups follow their first skill |
| Post with two tags | Both, by name; posts without tags get `[]` |
| Slug `' OR 1=1 --` | `undefined` |
| Every table empty | Lists are `[]`; `getProfile` throws |
| Deleting used media | Rejected by the database |
| Deleting a project | Its case study is deleted too |

- [ ] **Step 6: Run `npm test`** (expected: new tests FAIL), **implement, and run again** (expected: PASS). Use joins rather than one query per item.

`npm run check` may fail until Task 3 moves the pages to the new types.

- [ ] **Step 7: Commit** as `feat: add D1 schema and content service`.

---

### Task 2: Import current content

**Files:**
- Create: `seed/build-seed.ts`, `seed/build-seed.test.ts`, `seed/types.ts`, `seed/profile.ts`
- Move: `src/data/{projects,case-studies,experience,skills}.ts` to `seed/`
- Delete: `src/data/posts.ts` (only the sample post)
- Modify: `package.json`, `vitest.config.ts`

**Interfaces:**
- Produces: `buildSeedSql(): string`; scripts `db:migrate`, `db:seed`, and `db:reset`, all local only.

- [ ] **Step 1: Write the failing tests.** On a fresh test database, run the seed and assert through `createContent`:
  - 2 featured projects, 2 case studies with 4 sections each, 2 experiences, 4 skill groups, and no posts.
  - Project images and previews keep their current paths.
  - Biography and experience HTML contain the existing text. Highlights become a Markdown list.
  - The profile has the current name, role, email, location, CV link, and GitHub and LinkedIn links.
  - Running the seed again fails and changes no row counts.

- [ ] **Step 2: Run** (expected: FAIL), **implement, and run again** (expected: PASS).

The profile insert comes first: its fixed ID makes a second import fail before touching anything else. Escape quotes in every value, and normalize dates with `toISOString()`. Image sizes come from the files in `public/`.

- [ ] **Step 3: Add scripts.** Each passes `--config wrangler.jsonc`, because builds leave behind a generated config that Wrangler would otherwise prefer.
  - `db:migrate`: apply migrations locally
  - `db:seed`: write `.wrangler/seed.sql` and run it locally
  - `db:reset`: delete `.wrangler/state/v3/d1`, then migrate and seed

- [ ] **Step 4: Verify.** Run `npm run db:reset`, then query projects with `wrangler d1 execute DB --local`. Expected: 2 rows. `npm run db:seed` again fails.

- [ ] **Step 5: Commit** as `feat: import existing content into D1`.

---

### Task 3: Pages and public API

**Files:**
- Create: `src/server/content.ts`, `src/pages/sitemap-index.xml.ts`, `src/pages/sitemap-0.xml.ts`, `src/server/api/public.test.ts`
- Modify: every page except 404 and 500, `src/components/*.astro` that show content, `src/layouts/Page.astro`, `src/data/site.ts`, `src/server/api/public.ts`, `src/server/app.test.ts`, `astro.config.mjs`, `package.json`
- Delete: `src/lib/case-study.ts` and its test (now in the content service)

**Interfaces:**
- Consumes: `createDb`, `createContent`, `createTestDb`.
- Produces: `content`, built from `env.DB` imported from `cloudflare:workers`. `Page` takes a required `profile: Profile`, except with `minimal`.

- [ ] **Step 1: Write the failing API tests**, calling `createApp` with a test database as `DB`:

| Request | Expected |
|---|---|
| `GET /api/public/profile` | 200, `data` is the profile |
| `GET /projects`, `/case-studies`, `/experience`, `/skills`, `/posts` under `/api/public` | 200, `data` is a list; `[]` when empty |
| `GET /projects/:slug`, `/case-studies/:slug`, `/posts/:slug` | 200 with `data`, or JSON 404 if missing, draft, or scheduled |
| `GET /api/public/projects/%27` and `/%25` | JSON 404 |
| Any route while `DB` throws `secret detail` | JSON 500 without that text |

- [ ] **Step 2: Run** (expected: FAIL), **implement the routes, and run again** (expected: PASS).

- [ ] **Step 3: Move the pages to D1**

- Remove `prerender` from every page except 404 and 500. Detail pages load by slug and return `new Response(null, { status: 404 })` when nothing is found, which shows the branded 404.
- 404 and 500 use `Page` with `minimal`: no footer and no D1, so they work when D1 does not.
- Profile values (name, role, email, location, social links, CV link) come from `getProfile()`. Navigation, hero copy, time zone, section titles, and `shortName` stay in `site.ts`; remove what is no longer used.
- Page titles and descriptions use `seo`. Case study and post covers fall back to the project image, then `/og.png`.
- Replace `@astrojs/sitemap` with two routes: `sitemap-index.xml` points to `sitemap-0.xml`, which lists every public page. Uninstall the old package.

- [ ] **Step 4: Verify.** Run `npm test && npm run check && npm run build && npm run db:reset`, then preview. Expected:
  - Pages match Phase 2, apart from the skill chips and empty blog. Check by screenshot at 375 and 1440 px.
  - `/blog/` says `No posts yet.` `/projects/nope/` and `/projects/%27/` show the branded 404.
  - After setting a project to draft in local D1: its page and case study return 404, and it is gone from Home, `/hire/`, lists, API, and sitemap, without a rebuild.
  - After renaming the local `projects` table: `/` and `/projects/` show the complete branded 500 page, and the API returns JSON 500. Then run `npm run db:reset`.

- [ ] **Step 5: Commit** as `feat: serve pages and public API from D1`.

---

### Task 4: Check the running site

`check:site` reads built HTML files, but pages are no longer built ahead of time.

**Files:**
- Modify: `scripts/check-site.mjs`, `scripts/check-site.test.ts`, `package.json`

**Interfaces:**
- Produces: `checkSite(baseUrl: string): Promise<{ pages: number; problems: string[] }>`. `npm run check:site` resets local D1, starts a preview, checks it, and stops it.

- [ ] **Step 1: Convert the tests** to serve the same fixtures from a temporary local HTTP server. Keep every existing case, and add:

| Test | Expected |
|---|---|
| A page linked from Home but missing from the sitemap | Still checked |
| A sitemap page returning 404 or 500 | Reported |
| A link that redirects to its slash URL | Reported as no trailing slash |

- [ ] **Step 2: Run** (expected: FAIL), **implement, and run again** (expected: PASS). Crawl from `/` and the sitemap, treat `https://rahmattomy.com` URLs as local, skip `/admin/` and `/api/`, and never request other sites.

- [ ] **Step 3: Verify.** `npm run check:site` after a build: 0 problems, and no preview left running. Commit as `feat: check the running site`.

---

### Task 5: Staging database and CPU check

- [ ] **Step 1: Create the database.** Confirm with the owner, then run `npx wrangler d1 create rahmattomy-staging --location apac`. Put its ID in `wrangler.jsonc` and commit as `chore: connect staging database`. The ID is not a secret.

- [ ] **Step 2: Migrate, import, and deploy.** In the same confirmation:

```bash
npx wrangler d1 migrations apply DB --remote --config wrangler.jsonc
npx wrangler d1 execute DB --remote --config wrangler.jsonc --file .wrangler/seed.sql
npm run deploy:staging
```

Expected: the import reports no errors, and signed-out requests still redirect to Access.

- [ ] **Step 3: Measure CPU.** Run `npx wrangler tail --format json` while the owner opens Home, a project, and a case study about 20 times each. Record median and 95th percentile CPU per page, leaving out the first request.

| Result | Next |
|---|---|
| Median under 10 ms, no `exceededCpu` | Done |
| Otherwise | Report to the owner and propose page caching before Phase 4 |

- [ ] **Step 4: Document** the database commands in `README.md` and `CLAUDE.md`, and commit as `docs: add database workflow`.

## Phase 3 is done when

- Staging pages and the public API read from D1, and drafts appear nowhere.
- All checks pass, and CPU has been measured.
- The live site is untouched.
