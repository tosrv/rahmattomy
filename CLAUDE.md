## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

On the `cloudflare-cms` branch:

- On Windows, work inside WSL. Smart App Control blocks native tools this branch needs.
- The admin panel runs separately: `npm run dev:cms`, at `http://localhost:5173/admin/`. It needs the Astro dev server running too, for the API.
- The local database and images are separate from staging. `npm run db:reset` deletes the local content and imports `seed/` again.

## Admin panel (`cms/`)

React app for the owner only. The interface is in English and uses shadcn/ui components from `cms/src/components/ui`.

- Each content type is configured in `cms/src/resources.ts`. Short forms open in a drawer over the list (`drawer: true`: Skills, Categories, Tags, Experience). Long forms (Projects, Case studies, Posts) have their own page.
- Colors are tokens in `cms/src/styles.css`. The page and inputs use the light gray `page` color; the sidebar and cards are white. Every color token also needs a value under `.dark`.
- To add a shadcn component, run `npx shadcn add <name>` from the repo root. Then change any `from "cn"` import to `from "@/lib/utils"`, and uninstall the `cn` package if the CLI added it.
- Images are uploaded through the admin panel to R2 (binding `MEDIA`) and served from `/media/`. Do not add uploaded content to `public/`.

## Copy

Do not use em dashes in site copy. En dashes in date ranges are fine.

## Deployment

The site is static and deploys to GitHub Pages via `.github/workflows/deploy.yml` on every push to `main`. There is no Docker or server setup on `main`. Keep `public/CNAME` (custom domain `rahmattomy.com`) and don't add a `base` to `astro.config.mjs`. Run `npm run build` to verify changes before pushing.

The `cloudflare-cms` branch is the in-progress Cloudflare version. It deploys manually to staging with `npm run deploy:staging`. Do not merge it into `main` before cutover: that would break the GitHub Pages deploy. Run `npm test`, `npm run check`, and `npm run check:site` along with the build. Never apply a migration that drops a table: it also deletes rows that reference it. Content lives in D1: read it only in page frontmatter, through `src/server/content.ts`. Admin writes go through `/api/admin/*`, which checks the Cloudflare Access token in the Worker; never weaken that check or let the dev bypass reach a build.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
