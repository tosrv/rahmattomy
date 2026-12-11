# Public Portfolio (Phase 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build every public page of the portfolio, in the existing visual style, from local content.

**Architecture:** Pages get content only through async functions in `src/server/services/content.ts`, which read `src/data/` for now. Phase 3 replaces what is behind those functions with D1. Until then every page is prerendered, so visits use almost no Worker CPU.

**Tech Stack:** Astro 7, Tailwind 4, markdown-it, Vitest 5.

**Spec:** [2026-12-11-cloudflare-portfolio-cms-design.md](../specs/2026-12-11-cloudflare-portfolio-cms-design.md)

## Global Constraints

- Work in WSL at `~/rahmattomy`, on `cloudflare-cms`. Never push to `main`.
- Keep the current visual language: Satoshi, neutral palette, `max-w-6xl` container, rounded cards, dark mode. No new animations.
- Home keeps its sections, order, and anchor IDs. `/hire/` keeps its copy and layout.
- Every URL ends with a slash. Every page has one `h1`, a unique title, and a description.
- Never invent facts, results, or numbers about the owner's work. Leave out what is unknown.
- No em dashes in site copy.
- Out of scope: D1, public content API, CMS editing, RSS, search, contact form.

## Review Focus

1. A published case study whose project is a draft: not visible anywhere (Task 1).
2. Markdown containing HTML or a `javascript:` link: never active (Task 1).
3. A case study with only some sections: no empty headings (Task 4).
4. An unknown slug such as `/projects/nope/`: branded page with status 404 (Task 2).
5. Long titles, code, or URLs on a 375 px phone: no sideways page scroll (Task 6).

## Files

| File | Responsibility |
|---|---|
| `src/server/services/content.ts` | All content access and visibility rules |
| `src/lib/markdown.ts`, `src/lib/dates.ts` | Markdown rendering; date formatting |
| `src/data/*.ts` | Content, typed by `src/data/types.ts` |
| `src/components/PageHeader.astro`, `Prose.astro` | Shared page heading and long-form text |
| `src/components/ExperienceList.astro`, `SkillGroups.astro`, `PostList.astro`, `CaseStudyList.astro` | Shared lists |
| `src/pages/**` | Routes |
| `scripts/check-site.mjs` | Checks the built site |

---

### Task 1: Content layer

**Files:**
- Create: `src/data/types.ts`, `src/data/case-studies.ts`, `src/data/skills.ts`, `src/data/posts.ts`, `src/server/services/content.ts`, `src/lib/markdown.ts`, `src/lib/dates.ts`
- Modify: `src/data/projects.ts`, `src/data/experience.ts`, `src/components/Projects.astro`, `src/components/Work.astro`, `src/pages/hire.astro`, `package.json`
- Test: `src/server/services/content.test.ts`, `src/lib/markdown.test.ts`, `src/lib/dates.test.ts`

**Interfaces:**
- Produces, in `types.ts`:

```ts
export interface Publishable { status: 'draft' | 'published'; publishedAt: string } // ISO 8601 UTC
export interface Project extends Publishable {
	slug: string; title: string; subtitle?: string; description: string; category: string;
	tags: string[]; year?: number; image?: string; preview?: string; demo?: string; repo?: string; featured: boolean;
}
export const caseStudySections = [
	['context', 'Context and background'], ['problem', 'Problem statement'], ['constraints', 'Constraints'],
	['investigation', 'Investigation'], ['decisions', 'Technical decisions'], ['architecture', 'Architecture'],
	['implementation', 'Implementation'], ['results', 'Results'], ['tradeoffs', 'Tradeoffs'], ['lessons', 'Lessons learned'],
] as const;
export type SectionKey = (typeof caseStudySections)[number][0];
export interface CaseStudy extends Publishable {
	slug: string; projectSlug: string; title: string; summary: string; sections: Partial<Record<SectionKey, string>>;
}
export interface Experience {
	company: string; role: string; location: string; startMonth: string; endMonth?: string; // YYYY-MM
	highlights: string[]; tags?: string[];
}
export interface SkillGroup { category: string; skills: string[] }
export interface Post extends Publishable {
	slug: string; title: string; excerpt: string; body: string; category?: string; tags: string[]; cover?: string;
}
export interface ContentData {
	projects: Project[]; caseStudies: CaseStudy[]; experience: Experience[]; skillGroups: SkillGroup[]; posts: Post[];
}
```

- Produces, in `content.ts`: `createContent(data: ContentData, now: () => Date)`, and `content`, an instance built from `src/data/`. Methods, all returning Promises: `getProjects()`, `getFeaturedProjects()`, `getProject(slug)`, `getCaseStudies()`, `getCaseStudy(slug)`, `getCaseStudyForProject(projectSlug)`, `getExperience()`, `getSkillGroups()`, `getPosts()`, `getPost(slug)`. Single-item methods return `undefined` when missing or not public. Projects keep file order; posts are newest first.
- Produces: `renderMarkdown(source: string): string`, `formatPeriod(startMonth: string, endMonth?: string): string`, `formatDate(iso: string): string`.

- [ ] **Step 1: Commit this plan** as `docs: add phase 2 plan`, then run `npm i markdown-it && npm i -D @types/markdown-it` and set `engines.node` to `>=22.23.4`.

- [ ] **Step 2: Write the failing tests**

Build `content.test.ts` fixtures around `now = 2026-12-11T00:00:00Z` and assert:

| Test | Expected |
|---|---|
| Published, past date | Returned by list and single methods |
| Draft | Absent from lists; single method returns `undefined` |
| Published, date `2026-12-12` | Absent, same as a draft |
| Date exactly `now` | Visible |
| Published case study, draft project | Absent from all three case study methods |
| `getFeaturedProjects` | Only public projects with `featured: true` |
| `getPosts` | Newest first |

```ts
test('renders Markdown', () => expect(renderMarkdown('**hi**')).toBe('<p><strong>hi</strong></p>\n'));
test('escapes HTML', () => expect(renderMarkdown('<script>x</script>')).not.toContain('<script>'));
test('blocks script links', () => expect(renderMarkdown('[x](javascript:alert(1))')).not.toContain('href'));

test('period', () => expect(formatPeriod('2026-05', '2026-08')).toBe('May 2026 – August 2026'));
test('current period', () => expect(formatPeriod('2026-08')).toBe('August 2026 – Present'));
test('date uses Jakarta time', () => expect(formatDate('2026-12-10T18:00:00Z')).toBe('December 11, 2026'));
```

- [ ] **Step 3: Run `npm test`.** Expected: new tests FAIL, modules not found.

- [ ] **Step 4: Implement** the services and helpers. markdown-it's defaults already block HTML and script links; do not enable `html`.

- [ ] **Step 5: Move the content**

- Projects: slugs `u-short` and `yellow-store`, category `Web application`, both featured and published at `2026-11-25T00:00:00Z`.
- Experience: `2026-08` to present, and `2026-05` to `2026-08`.
- Skill groups: **Languages** JavaScript, TypeScript, Go; **Frontend** React.js, Next.js, Tailwind CSS, HTMX; **Backend** Node.js, Express.js, PostgreSQL, SQLite; **Tools** Git, Linux.
- Posts: one, slug `sample-post`, titled `Sample post`, covering every Markdown element (headings, lists, code, quote, link, table). Its excerpt says it is a placeholder. Phase 3 must not import it.
- Case studies: an empty array until Task 4.
- `Projects.astro` shows featured projects, `Work.astro` uses `getExperience()` and `formatPeriod`, and `hire.astro` uses `getProjects()`.

- [ ] **Step 6: Verify.** Run `npm test && npm run check && npm run build`. Expected: all pass. Home and `/hire/` still match the Phase 1 baseline in `~/.cache/rahmattomy-baseline`.

- [ ] **Step 7: Commit** as `feat: add content layer`.

---

### Task 2: Page foundation

**Files:**
- Create: `src/components/PageHeader.astro`, `src/components/Prose.astro`, `src/pages/404.astro`, `src/pages/500.astro`, `scripts/check-site.mjs`
- Modify: `src/layouts/Layout.astro`, `src/components/Navbar.astro`, `src/components/Footer.astro`, `src/data/site.ts`, `src/styles/global.css`, `src/pages/index.astro`, `package.json`

**Interfaces:**
- Produces: `<PageHeader title intro? />` (renders the `h1`); `<Prose html />`; `Layout` props `type?: 'website' | 'article'`, `publishedTime?: string`, and `noindex?: boolean`; `npm run check:site`.

- [ ] **Step 1: Write `scripts/check-site.mjs`**

It reads every HTML file in `dist/client`, except `admin/`, and exits 1 listing each problem: an internal link, image, or `#anchor` that does not exist; an internal page link without a trailing slash; not exactly one `h1`; a missing or duplicate title or description; an image without `alt`.

Script: `"check:site": "node scripts/check-site.mjs"`. Also add it to `deploy:staging` after the build.

- [ ] **Step 2: Prove it catches problems.** Build, then run it against a temporary copy with a broken link and a second `h1`. Expected: exits 1 and names both. On the real build, expected: exits 0.

- [ ] **Step 3: Build the foundation**

- Nav: Projects `/projects/`, Experience `/experience/`, Blog `/blog/`, About `/about/`, Contact `/contact/`. The current section gets `aria-current="page"`.
- Footer: add Case studies and Skills links.
- Layout: a "Skip to content" link to `#main`; every page's `<main>` gets `id="main"`. Article pages set `og:type` and `article:published_time`.
- `Prose`: styles in `global.css`, about 70 characters wide, with tables and code scrolling inside their own box.
- 404 says `Page not found` with links to Home and Projects. 500 says `Something went wrong`. Both are `noindex`.
- `index.astro` gets `export const prerender = true`.

Nav and footer links fail `check:site` until Tasks 3 to 5 add those pages. That is expected.

- [ ] **Step 4: Verify.** Run `npm test && npm run check && npm run build && npm run check:site`. Expected: the only problems listed are links to `/projects/`, `/experience/`, `/blog/`, `/about/`, `/contact/`, `/case-studies/`, and `/skills/`. Under `npm run preview`, `/nope/` shows the branded page with status 404.

- [ ] **Step 5: Commit** as `feat: add page foundation`.

---

### Task 3: Project pages and images

**Files:**
- Create: `src/pages/projects/index.astro`, `src/pages/projects/[slug].astro`, WebP files in `public/projects/`
- Modify: `src/components/ProjectCard.astro`, `src/data/projects.ts`
- Delete: `public/projects/*.gif`

**Interfaces:**
- Consumes: `content`, `PageHeader`, `Layout`.
- Produces: routes `/projects/` and `/projects/[slug]/`.

- [ ] **Step 1: Convert the GIFs.** They total 20 MB. For each, make a still `<slug>.webp` under 100 KB, used as `image`, and an animated `<slug>-preview.webp` under 3 MB, used as `preview`. Reduce width before quality, but keep at least 800 px. Look at the results: text must stay readable.

- [ ] **Step 2: Build the pages**

- List: `PageHeader` titled `Projects`, then the existing card grid.
- Detail, in order: title and subtitle; description; links; preview; a facts row with category, year, and technologies; a case study link if one is public; a link back to all projects. People who prefer reduced motion get the still image.
- Cards: the title links to the detail page, with the same look otherwise. Cards now show the still image.
- Detail routes use `getStaticPaths` from `getProjects()`.

- [ ] **Step 3: Verify.** Run the Task 2 checks. Expected: no `/projects/` problems remain. `/projects/u-short/` and `/projects/yellow-store/` return 200; `/projects/nope/` returns the branded 404.

- [ ] **Step 4: Commit** as `feat: add project pages`.

---

### Task 4: Case studies

**Files:**
- Create: `src/components/CaseStudyList.astro`, `src/pages/case-studies/index.astro`, `src/pages/case-studies/[slug].astro`, `src/lib/case-study.ts`
- Modify: `src/data/case-studies.ts`
- Test: `src/lib/case-study.test.ts`

**Interfaces:**
- Consumes: `content`, `renderMarkdown`, `caseStudySections`.
- Produces: `visibleSections(caseStudy: CaseStudy): { key: SectionKey; title: string; html: string }[]`; routes `/case-studies/` and `/case-studies/[slug]/`.

- [ ] **Step 1: Write the failing test.** Given sections `results: 'R'`, `context: 'C'`, and `problem: '  '`, `visibleSections` returns only `context` then `results`, in spec order, with titles and rendered HTML.

- [ ] **Step 2: Run `npm test`** (expected: FAIL), **implement, and run again** (expected: PASS).

- [ ] **Step 3: Build the pages.** Detail: title, summary, project link, a list of section links, then each section under an `h2` whose ID is its key.

- [ ] **Step 4: Draft two case studies from evidence**

Slugs `u-short` and `yellow-store`. Read the source at `github.com/tosrv/u-short` and `github.com/tosrv/Mini-Store`, and write only what the code or README shows. Typically that supports context, technical decisions, architecture, and implementation. Describe what was chosen, not why, unless the reason is documented. Leave the other sections out. These are drafts for the owner to correct.

- [ ] **Step 5: Verify** with the Task 2 checks, and that each project page links to its case study. Commit as `feat: add case studies`.

---

### Task 5: Remaining pages

**Files:**
- Create: `src/pages/{about,experience,skills,contact}.astro`, `src/pages/blog/index.astro`, `src/pages/blog/[slug].astro`, `src/components/{ExperienceList,SkillGroups,PostList}.astro`
- Modify: `src/components/Work.astro`

**Interfaces:**
- Consumes: everything above. `ExperienceList` is extracted from `Work.astro`, which then uses it.

- [ ] **Step 1: Build the pages**

| Page | Content |
|---|---|
| `/about/` | Existing About paragraphs, links to Experience and Skills, social links |
| `/experience/` | `ExperienceList` and the existing CV link |
| `/skills/` | `SkillGroups`, with no proficiency bars |
| `/contact/` | Email button, location and time zone, social links, link to `/hire/` |
| `/blog/` | Title, date, and excerpt per post; `No posts yet.` when empty |
| `/blog/[slug]/` | Title, date, category, tags, and body |

Home's markup does not change when `ExperienceList` is extracted.

- [ ] **Step 2: Verify.** Run `npm test && npm run check && npm run build && npm run check:site`. Expected: all pass with no problems. The sitemap lists every page except 404 and 500.

- [ ] **Step 3: Commit** as `feat: add about, experience, skills, contact, and blog pages`.

---

### Task 6: Quality check and staging

- [ ] **Step 1: Check visually.** Screenshot every page with Chrome at 375, 768, and 1440 px, in light and dark mode. Look at each one. Expected: consistent with Home, nothing cut off or overlapping, and `document.documentElement.scrollWidth` no wider than the window. For the 375 px check, temporarily use an 80-character unbroken title and a long code line.

- [ ] **Step 2: Check by keyboard.** On Home and a project page, Tab reaches the skip link first, focus is always visible, and the mobile menu opens and closes.

- [ ] **Step 3: Run Lighthouse** on Home, a project, a case study, and a post, in mobile mode. Expected: Accessibility, Best Practices, and SEO at least 95; Performance at least 90. Fix what falls short.

- [ ] **Step 4: Update `README.md`** (structure and content editing), and commit fixes as `fix: polish portfolio pages`.

- [ ] **Step 5: Deploy.** Confirm with the owner, then run `npm run deploy:staging`. Expected: staging still redirects to Access when signed out.

- [ ] **Step 6 (owner): Review staging** on a phone and desktop, and correct the case study drafts and skill groups.

## Phase 2 is done when

- Every page in the spec works on mobile and desktop, in light and dark mode.
- All checks pass, and the owner has reviewed staging.
- The live site is untouched.
