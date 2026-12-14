# Phase 6: Production Cutover Plan

> For agentic workers: execute inline with superpowers:executing-plans. Code tasks use TDD. Every step that touches Cloudflare, DNS, GitHub settings or `main` needs the user's approval at that step.

**Goal:** rahmattomy.com runs on the Cloudflare Worker with its own D1 and R2, the CMS is locked to the owner, and GitHub Pages is retired, with a tested way back at every step.

**Spec:** `docs/superpowers/specs/2026-12-11-cloudflare-portfolio-cms-design.md` (Environments, Cutover, Phase 6).

## Facts this plan relies on

- DNS for rahmattomy.com is already on Cloudflare (proxied), MX uses Cloudflare Email Routing, and `www` already redirects to the apex with a 301. Spec cutover steps 2 and 3 (nameserver move) are done.
- `main` has one commit not on this branch's tip that is already merged in (`0e1505a`), so the branch is up to date.
- Staging holds the content the owner has edited; production starts from a copy of it.

## Global Constraints

- Never push to `main` directly. The merge happens through a pull request at the end, after the user agrees.
- Do not touch MX, SPF, DKIM, DMARC or Email Routing records.
- Production: `workers_dev: false`, `preview_urls: false`, `SITE_ENV: "production"`, Access only on `/admin/*` and `/api/admin/*`.
- Keep a rollback for each step, written before the step runs.

## Tasks

### Task 1: Production config (code)
- [ ] `wrangler.jsonc`: add `env.production` with name `rahmattomy`, its own D1 (`rahmattomy-production`) and R2 (`rahmattomy-media`), `SITE_ENV: "production"`, its own `ACCESS_AUD`, `workers_dev: false`, `preview_urls: false`, and `routes` with a custom domain. The domain starts as `new.rahmattomy.com` for testing (Task 5).
- [ ] Scripts: `deploy:production` (tests, check, build, check:site, then `wrangler deploy --env production`) and `db:migrate:production`.
- [ ] Test that reads `wrangler.jsonc` and fails if production enables `workers_dev` or preview URLs, or shares a database or bucket with staging.

### Task 2: Search engines (code)
- [ ] `/robots.txt` from the Worker: production allows crawling and lists the sitemap; anything else disallows all. Tests for both.
- [ ] Confirm the production response has no `X-Robots-Tag: noindex`, and the canonical URLs and sitemap use `https://rahmattomy.com`.

### Task 3: Copy staging content to production (code)
- [ ] `scripts/copy-content.mjs`: exports the staging D1 data (no schema) with `wrangler d1 export --no-schema`, and lists the R2 objects that the media table points to, then copies each object to the production bucket. Dry run by default; `--apply` does the work. Tests for the key list and the dry run.

### Task 4: Production resources (needs approval, user steps)
- [ ] Me, with approval: create D1 `rahmattomy-production` and R2 `rahmattomy-media`, apply migrations, run the copy script.
- [ ] User: in Zero Trust, add a self-hosted Access application for `rahmattomy.com/admin`, `rahmattomy.com/api/admin` (and the same paths on `new.rahmattomy.com`), allowing only your email; send me its AUD.
- [ ] User: `npx wrangler secret put ADMIN_EMAIL --env production`.
- [ ] User: export the DNS zone (DNS > Records > Import and Export > Export) and keep the file. This is the rollback.

### Task 5: Trial on new.rahmattomy.com (needs approval)
- [ ] Deploy with the custom domain `new.rahmattomy.com`. Check: every public page, 404, sitemap, robots, images from `/media/`, no `noindex`; `/admin/` and `/api/admin/me` ask for sign-in; CMS works after sign-in; CPU stays under 10 ms.
- [ ] Rollback: delete the Worker's custom domain. Nothing else changed.

### Task 6: Cutover (needs approval, timed with the user)
- [ ] Remove the apex records that point to GitHub Pages, then add `rahmattomy.com` as the Worker's custom domain and keep the `www` redirect. Remove `new.rahmattomy.com`.
- [ ] Check the same list as Task 5 on rahmattomy.com, plus that email still arrives (send yourself a test mail).
- [ ] Rollback: remove the custom domain and import the saved GitHub Pages records. GitHub Pages keeps serving until Task 7, so this works within minutes.

### Task 7: Retire GitHub Pages (after a few calm days, needs approval)
- [ ] User: GitHub repository Settings > Pages > disable.
- [ ] Remove `.github/workflows/deploy.yml` and `public/CNAME`; update CLAUDE.md and README deployment sections to the Cloudflare workflow.
- [ ] Open a pull request from `cloudflare-cms` into `main`; merge after the user agrees. Removing the workflow in the same merge means no Pages build runs.
