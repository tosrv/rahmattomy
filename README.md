# Rahmat Tomy — Portfolio

Personal portfolio website of **Rahmat Tomy Apriliyanto**, Full Stack Developer based in Jakarta, Indonesia.

Built with [Astro](https://astro.build) and [Tailwind CSS v4](https://tailwindcss.com).

## Features

- Homepage: Hero → Projects → Work → About → Contact
- Pages for projects, case studies, experience, skills, blog, about, and contact
- `/hire` page for client projects: services, process, FAQ, and a "Start a project" email CTA
- Dark mode toggle that follows the system preference and remembers the visitor's choice
- Responsive navbar with an animated burger menu on mobile
- Live local clock (WIB / UTC+7) in the hero
- Content stored in Cloudflare D1 and edited in an admin panel at `/admin/`
- Images uploaded to Cloudflare R2
- SEO basics: meta/Open Graph tags, canonical URL, and an auto-generated sitemap
- Self-hosted [Satoshi](https://www.fontshare.com/fonts/satoshi) font
- Floating scroll-to-top button that appears after scrolling down
- Live site on GitHub Pages until the move to Cloudflare

## Project Structure

```text
/
├── .github/workflows/
│   └── deploy.yml          # Build & deploy to GitHub Pages
├── cms/                    # Admin panel (React, Vite, shadcn/ui)
├── public/
│   ├── CNAME               # Custom domain for GitHub Pages
│   ├── favicon.svg
│   ├── fonts/              # Satoshi .woff2 files
│   ├── projects/           # Project images (WebP): a still and an animated preview
│   └── resume/             # Resume PDF
├── src/
│   ├── components/         # Page sections and shared pieces
│   ├── data/               # Site copy, /hire copy, and content types
│   ├── layouts/
│   │   ├── Layout.astro    # <head>, SEO tags, theme init, scroll-to-top
│   │   └── Page.astro      # Standard inner page: navbar, main, footer
│   ├── lib/                # Markdown and date helpers
│   ├── pages/              # Routes
│   ├── server/             # API, database schema, and content queries
│   └── styles/
│       └── global.css      # Tailwind, fonts, dark mode palette
├── migrations/             # D1 migrations
├── seed/                   # Content for the first import
├── scripts/                # Build checks
├── astro.config.mjs
├── wrangler.jsonc          # Cloudflare Worker, D1, and R2 settings
└── package.json
```

## Getting Started

Requires **Node.js 22.23.4+**.

```sh
npm install
npm run check
npm run db:reset
npm run dev
```

The dev server runs at `http://localhost:4321`.

## Commands

| Command           | Action                                       |
| :---------------- | :------------------------------------------- |
| `npm install`     | Install dependencies                         |
| `npm run dev`     | Start the local dev server                   |
| `npm run build`   | Build the production site to `./dist/`       |
| `npm run preview` | Preview the production build locally         |

## Editing Content

Projects, case studies, posts, experience, skills, and profile live in the D1 database. Edit them in the admin panel: `/admin/` on staging, or `http://localhost:5173/admin/` locally (run `npm run dev` and `npm run dev:cms`). Local content is separate from staging.

`seed/` is only the starting content. `npm run db:reset` deletes the local database and imports it again.

Other copy stays in code:

- **SEO, navigation, hero, and section titles:** `src/data/site.ts`
- **Hire page:** `src/data/hire.ts`

## Deployment

This section describes the live site, which is still built from `main`. For this branch, see [Cloudflare version](#cloudflare-version-in-progress).

The site is hosted on **GitHub Pages** at [rahmattomy.com](https://rahmattomy.com).

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the site with [`withastro/action`](https://github.com/withastro/action) and publishes `dist/` with `actions/deploy-pages`. It can also be triggered manually from the Actions tab.

One-time setup:

1. In the repo, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Point the domain's DNS at GitHub Pages: `A` records for `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (optionally a `CNAME` for `www` → `tosrv.github.io`).
3. Once the domain resolves, enable **Enforce HTTPS**.

The custom domain is set by `public/CNAME`. Since the site is served from the domain root, no `base` option is needed in `astro.config.mjs`.

## Cloudflare version (in progress)

The `cloudflare-cms` branch runs the site, API, and admin panel on one Cloudflare Worker. It deploys manually to staging and does not affect the live site.

On Windows, work inside WSL. Smart App Control blocks tools this branch needs. Requires **Node.js 22.23.4+**.

| Command                  | Action                                                        |
| :----------------------- | :------------------------------------------------------------ |
| `npm run dev`            | Start the site and API at `http://localhost:4321`             |
| `npm run dev:cms`        | Start the admin panel at `http://localhost:5173/admin/` (also needs `npm run dev`) |
| `npm test`               | Run tests                                                     |
| `npm run check:site`     | Preview the build and check it for broken links               |
| `npm run db:reset`       | Delete the local database and import the seed content again. Stop dev servers first |
| `npm run db:migrate`     | Apply new migrations to the local database                    |
| `npm run db:generate`    | Create a migration after changing `src/server/db/schema.ts`   |
| `npm run check`          | Generate Cloudflare types and check TypeScript                |
| `npm run build`          | Build the site and admin panel to `dist/`                             |
| `npm run deploy:staging` | Test, build, and deploy to staging                            |

**Read every generated migration first.** Never apply one that drops a table: rows that reference it are deleted too. Rewrite it by hand; `npm test` catches this.

Before deploying a new migration, apply it to staging: `npx wrangler d1 migrations apply DB --remote --config wrangler.jsonc`.

### Admin sign-in

The admin panel at `/admin/` and the API under `/api/admin/` are for the owner only. Cloudflare Access signs you in, and the Worker checks the Access token again on every admin request. It needs:

- `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` in `wrangler.jsonc`. The AUD is the Application Audience tag in Zero Trust > Access > Applications.
- The secret `ADMIN_EMAIL`, set with `npx wrangler secret put ADMIN_EMAIL`.

If any of these is missing, every admin request is refused. With `npm run dev`, sign-in is skipped and you act as `dev@localhost`; a built Worker never skips it.

## Dark Mode

Dark mode is class-based (`.dark` on `<html>`). In `src/styles/global.css` the `neutral-*` and `white` colors are flipped under `.dark`, so components using those colors adapt automatically. For any other color, add a `dark:` variant.
