# Cloudflare Portfolio CMS: Design

Date: 2026-12-11
Branch: `cloudflare-cms`
Status: awaiting approval

Items marked **(call)** were not discussed. They are proposed defaults, open to correction.

## Intent

Turn rahmattomy.com from a static Astro site into a portfolio whose content is managed in a CMS, without editing source code. It is the real production portfolio, and also a practical way to explore Cloudflare's full-stack platform.

## Goals

- Manage projects, case studies, experience, skills, posts, media, and profile from `/admin`.
- Published changes appear on the site without a rebuild.
- Keep the existing visual design and the `/hire/` page.
- Keep the current GitHub Pages site live until the new one is proven.

## Non-goals

- Multiple users, roles, or public registration.
- Content in more than one language.
- Comments, newsletter, or site search.
- A contact form. Contact stays email and links **(call)**.
- Editing hero copy, navigation, or `/hire/` in the CMS. These stay in code **(call)**.

## Must not happen

- Draft content reaches a public page, API response, or sitemap.
- The live site or `me@rahmattomy.com` email breaks during migration.
- The CMS becomes more work to maintain than editing files.

## Approaches considered

| Approach | Tradeoff | Outcome |
|---|---|---|
| One Worker for site, API, and CMS | Simplest; a bad deploy can affect both site and CMS | **Chosen** |
| Two Workers: site, and CMS + API | Separate deploys, but double the configuration | Rejected: no benefit for one maintainer |
| Static site rebuilt on publish | Keeps GitHub Pages, but publishing waits for a build | Rejected: content should go live immediately |

For login, Cloudflare Access was chosen over Better Auth: with one admin it needs no user tables, passwords, or session code. Revisit if more users are needed.

## Architecture

| Path | Handled by | Access |
|---|---|---|
| `/*` | Astro, rendered on request | Public |
| `/api/public/*` | Hono | Public, published content only |
| `/media/*` | Worker, streaming from R2 | Public |
| `/admin/*` | React static files, with SPA fallback | Cloudflare Access |
| `/api/admin/*` | Hono | Cloudflare Access, verified again by the Worker |

Astro pages and Hono handlers call the same functions in `src/server/services/`. Pages do not call the API over HTTP. Services own business rules and queries; handlers only parse input, call a service, and shape the response.

```
src/
  pages/, components/, layouts/   public site
  server/
    api/        Hono routes
    services/   business logic and queries
    db/         Drizzle schema
    auth.ts     Access token verification
  worker.ts     Worker entrypoint
cms/            React + Vite app, built with base path /admin/
migrations/     D1 migrations
wrangler.jsonc
```

One `package.json` at the root **(call)**: two apps in one deploy do not need workspaces.

Adapter settings **(call)**: sessions off and images passed through, so no KV or Images binding is created. `/hire/` is prerendered.

### Dependencies

| Package | Reason |
|---|---|
| `@astrojs/cloudflare`, `wrangler` | Run Astro on Workers. Requires Astro 7.4 or later (installed: 7.3.8) |
| `hono`, `zod` | API routing and input validation |
| `drizzle-orm`, `drizzle-kit` | Typed queries and SQL migrations |
| `jose` | Access token verification |
| `react`, `vite` | CMS |
| A Markdown renderer | Runs on save, with raw HTML disabled |
| `vitest` | Tests for services and authorization |

## Environments

| | Local | Staging | Production |
|---|---|---|---|
| URL | localhost | `*.workers.dev` | rahmattomy.com |
| D1 and R2 | Local emulation | Own database and bucket | Own database and bucket |
| Access | Development bypass | Entire site locked, `noindex` | `/admin/*` and `/api/admin/*` locked |

The development bypass depends on a build-time flag, so it is absent from deployed code. Production disables its `workers.dev` and preview URLs, which would otherwise be a way around Access.

## Data model

Every table has an integer `id`, `created_at`, and `updated_at`, except join tables and the single-row `profile`. Dates are ISO 8601 UTC text.

| Table | Main fields |
|---|---|
| `profile` | name, role, biography (Markdown), image, email, location, resume URL, social links (JSON) |
| `projects` | title, slug, subtitle, description, year, thumbnail, category, tech stack (JSON), live URL, repo URL, featured, sort order, status, published date, SEO title, SEO description |
| `project_images` | project, media, sort order |
| `case_studies` | project (unique), title, slug, summary, cover, sections (JSON), status, published date, SEO title, SEO description |
| `experiences` | company, position, employment type, location, start month, end month (empty means current), description (Markdown), tech (JSON), sort order |
| `skills` | name, category, optional label, sort order |
| `posts` | title, slug, excerpt, Markdown, rendered HTML, cover, category, featured, status, published date, SEO title, SEO description |
| `categories` | name, slug, kind (`project` or `post`) |
| `tags`, `post_tags` | name and slug; post-to-tag join |
| `media` | R2 key, filename, MIME type, size, width, height, alt text |

- Slugs are unique per table (per kind for categories). Status and published date are indexed together.
- Image references use foreign keys that block deleting media in use. Deleting a project removes its case study and gallery rows, after confirmation in the CMS.
- Case study sections are the ten from the PRD, in fixed order. Each stores Markdown and rendered HTML. Empty sections are hidden publicly.
- Experience and skills have no draft state: saved means visible **(call)**.

## Publishing rules

- Public means status is `published` and the published date is not in the future. One shared filter enforces this for pages, API, and sitemap.
- A case study is public only if its project is too.
- Saving a published item updates the live site immediately. There is no separate draft of a published item **(call)**.
- Slugs are generated from the title and can be edited. Changing a published slug shows a warning; the old URL returns 404 **(call)**.
- Missing SEO fields fall back to title and description; a missing cover falls back to `/og.png`.

## Pages

`/`, `/about/`, `/projects/`, `/projects/[slug]/`, `/case-studies/`, `/case-studies/[slug]/`, `/experience/`, `/skills/`, `/blog/`, `/blog/[slug]/`, `/contact/`, `/hire/`, and 404.

- Home keeps its current sections, showing featured projects.
- URLs keep their trailing slash, matching the live site.
- `@astrojs/sitemap` cannot list pages rendered from D1, so it is replaced by a generated sitemap at the same `/sitemap-index.xml` URL.

## API

Public, read-only: the PRD endpoints, plus `/api/public/case-studies` and `/:slug`, which the PRD omitted.

Admin: list, read, create, update, and delete for projects, case studies, experience, skills, posts, categories, and tags; upload, list, and delete for media; read and update for profile; and `/api/admin/stats` for the dashboard.

Errors always use `{ "error": { "code", "message", "fields?" } }` with the matching HTTP status. Internal details are logged, never returned.

## Security

- The Worker verifies the Access token's signature, issuer, audience, and expiry on every admin request, and checks the email against a configured admin address. It fails closed if configuration is missing.
- Admin writes must come from the site's own origin, to block cross-site requests.
- All input is validated on the server. Links accept only `https:`, `mailto:`, or site-relative URLs.
- The frontend bundles contain no secrets.

### Uploads

- JPEG, PNG, WebP, and GIF, up to 5 MB **(call)**. SVG is rejected because it can carry scripts.
- File type is checked from content, not the filename. Storage keys are random.
- The CMS shrinks images, except GIFs, in the browser before upload.
- Deletion is refused while an image is used by a record or inside Markdown.

## Testing

Automated tests focus on what would hurt most: drafts never leaking, admin routes rejecting missing or invalid tokens, input and upload validation, and slug generation. Each phase also requires a passing `npm run build` and a manual check on staging.

## Risks

| Risk | Response |
|---|---|
| Email breaks when DNS moves | Copy and compare MX, SPF, DKIM, and DMARC records before switching |
| Free plan allows 10 ms CPU per request | Render Markdown on save; measure on staging; use the paid plan if needed |
| Hono 5 with Astro is unverified | Test first in Phase 1; fall back to Hono 4 |
| Access rules limited to a path on `workers.dev` are unconfirmed | Lock all of staging |

## Phases

1. **Foundation.** Done when staging serves the current site unchanged, a sample API route, and an empty CMS page, all behind Access.
2. **Portfolio.** Done when every page works on mobile and desktop with mock content.
3. **Backend.** Done when pages and the public API read from D1, with `src/data/` content imported.
4. **CMS.** Done when projects, experience, skills, posts, and profile can be managed, and unauthenticated requests are rejected.
5. **Media and publishing.** Done when uploads, case studies, SEO, and draft/publish work end to end.
6. **Production.** Done when rahmattomy.com runs on Cloudflare.

Each phase gets its own implementation plan.

### Cutover

1. Test fully on staging.
2. Copy DNS records to Cloudflare and compare them, then switch nameservers, leaving the site pointed at GitHub Pages.
3. Confirm the site and email still work.
4. Point the domain to the Worker. To roll back, restore the GitHub Pages records.
5. Once stable, disable GitHub Pages, and remove `deploy.yml` and `public/CNAME`.
6. Update the deployment section of `CLAUDE.md`, then merge to `main`.

Until then, live-site fixes go to `main` and are merged into `cloudflare-cms`.
