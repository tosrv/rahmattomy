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
- Content kept in plain TypeScript data files for easy editing
- SEO basics: meta/Open Graph tags, canonical URL, and an auto-generated sitemap
- Self-hosted [Satoshi](https://www.fontshare.com/fonts/satoshi) font
- Floating scroll-to-top button that appears after scrolling down
- Static output, deployed automatically to GitHub Pages

## Project Structure

```text
/
├── .github/workflows/
│   └── deploy.yml          # Build & deploy to GitHub Pages
├── public/
│   ├── CNAME               # Custom domain for GitHub Pages
│   ├── favicon.svg
│   ├── fonts/              # Satoshi .woff2 files
│   ├── projects/           # Project images (WebP): a still and an animated preview
│   └── resume/             # Resume PDF
├── src/
│   ├── components/         # Page sections and shared pieces
│   ├── data/
│   │   ├── site.ts         # Profile, SEO, nav, socials, section text
│   │   ├── experience.ts   # Work experience entries
│   │   ├── hire.ts         # /hire page copy (set bookingUrl to show a booking button)
│   │   ├── projects.ts     # Projects
│   │   ├── case-studies.ts # Case studies (Markdown sections)
│   │   ├── posts.ts        # Blog posts (Markdown)
│   │   └── skills.ts       # Skill groups
│   ├── layouts/
│   │   ├── Layout.astro    # <head>, SEO tags, theme init, scroll-to-top
│   │   └── Page.astro      # Standard inner page: navbar, main, footer
│   ├── lib/                # Markdown and date helpers
│   ├── pages/              # Routes
│   ├── server/             # API and content access
│   └── styles/
│       └── global.css      # Tailwind, fonts, dark mode palette
├── astro.config.mjs
└── package.json
```

## Getting Started

Requires **Node.js 22.23.4+**.

```sh
npm install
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

All content lives in `src/data/` — components only handle layout.

- **Profile, SEO, nav, socials, Hero, About, Contact, Footer, section titles** — edit `src/data/site.ts`
- **Projects** — edit `src/data/projects.ts`
- **Work experience** — edit `src/data/experience.ts`
- **Skills page** — edit `src/data/skills.ts`
- **Case studies** — edit `src/data/case-studies.ts`. Empty sections are hidden.
- **Blog** — edit `src/data/posts.ts`. Use `status: 'draft'` to hide a post.
- **Hire page** — edit `src/data/hire.ts`
- **Site URL** (used for the sitemap and canonical links) — set `site` in `astro.config.mjs`

## Deployment

The site is hosted on **GitHub Pages** at [rahmattomy.com](https://rahmattomy.com).

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the site with [`withastro/action`](https://github.com/withastro/action) and publishes `dist/` with `actions/deploy-pages`. It can also be triggered manually from the Actions tab.

One-time setup:

1. In the repo, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Point the domain's DNS at GitHub Pages: `A` records for `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (optionally a `CNAME` for `www` → `tosrv.github.io`).
3. Once the domain resolves, enable **Enforce HTTPS**.

The custom domain is set by `public/CNAME`. Since the site is served from the domain root, no `base` option is needed in `astro.config.mjs`.

## Cloudflare version (in progress)

The `cloudflare-cms` branch runs the site, API, and CMS on one Cloudflare Worker. It deploys manually to staging and does not affect the live site.

On Windows, work inside WSL. Smart App Control blocks tools this branch needs. Requires **Node.js 22.23.4+**.

| Command                  | Action                                                        |
| :----------------------- | :------------------------------------------------------------ |
| `npm run dev`            | Start the site and API at `http://localhost:4321`             |
| `npm run dev:cms`        | Start the CMS at `http://localhost:5173/admin/` (also needs `npm run dev`) |
| `npm test`               | Run tests                                                     |
| `npm run check:site`     | Check the built site for broken links and missing basics      |
| `npm run check`          | Generate Cloudflare types and check TypeScript                |
| `npm run build`          | Build the site and CMS to `dist/`                             |
| `npm run deploy:staging` | Test, build, and deploy to staging                            |

Run `npm run check` once after installing: it generates types the editor needs.

## Dark Mode

Dark mode is class-based (`.dark` on `<html>`). In `src/styles/global.css` the `neutral-*` and `white` colors are flipped under `.dark`, so components using those colors adapt automatically. For any other color, add a `dark:` variant.
