## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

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
