# Cloudflare Foundation (Phase 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Serve the current site unchanged, a sample API route, and an empty CMS page from one Cloudflare Worker on a locked staging URL.

**Architecture:** A Hono app is the Worker entrypoint. It owns `/api/*` and `/admin/*`, and passes everything else to Astro's Cloudflare handler. The React CMS builds into Astro's static output under `/admin/`.

**Tech Stack:** Astro 7, `@astrojs/cloudflare` 14, Wrangler 4, Hono 5, React 19, Vite 8, Vitest 5.

**Spec:** [2026-12-11-cloudflare-portfolio-cms-design.md](../specs/2026-12-11-cloudflare-portfolio-cms-design.md)

## Global Constraints

- Work only on `cloudflare-cms`. Never push to `main`: that deploys the live site.
- Keep `public/CNAME` and `.github/workflows/deploy.yml` until cutover.
- Astro 7.4 or later; Node 22.23.4 or later (required by Astro 7.5).
- TypeScript 6, not 7: `@astrojs/check` does not support 7.
- Errors use `{ "error": { "code", "message", "fields?" } }`. Never return internal details.
- URLs keep their trailing slash. No visual changes to the site.
- Sessions off, images passed through: no KV or Images binding.
- No em dashes in site copy.
- Out of scope: D1 and Drizzle (Phase 3), token verification (Phase 4), R2 (Phase 5), production config (Phase 6). No `/api/admin/*` routes yet.

## Review Focus

1. Unknown `/api/...` path: JSON 404, not an HTML page (Task 2).
2. Unexpected exception: generic JSON 500 with no leaked message (Task 2).
3. Refreshing a deep CMS URL such as `/admin/projects/1`: loads the CMS (Task 3).
4. Missing CMS script after a deploy: 404, not HTML served as JavaScript (Task 3).
5. Lookalike paths such as `/apiary` or `/administrator`: go to Astro (Tasks 2 and 3).

## Files

| File | Responsibility |
|---|---|
| `wrangler.jsonc` | Worker config, staging only |
| `astro.config.mjs` | Server rendering with the Cloudflare adapter |
| `src/worker.ts` | Entrypoint: connects the Hono app to Astro |
| `src/server/app.ts` | Hono app: top-level routing and errors |
| `src/server/api/public.ts` | Public API routes |
| `src/server/app.test.ts` | Routing tests |
| `cms/` | React CMS |

---

### Task 1: Run the current site on Workers locally

**Files:**
- Create: `wrangler.jsonc`
- Modify: `package.json`, `astro.config.mjs`, `src/pages/hire.astro`, `.gitignore`

**Interfaces:**
- Produces: `npm run build`, `npm run preview`, `npm run check`, `npm run types`; the global `Env` type in generated `worker-configuration.d.ts`.

- [ ] **Step 1: Commit the approved docs**

```bash
git add docs && git commit -m "docs: add Cloudflare CMS design and phase 1 plan"
```

- [ ] **Step 2: Save a baseline of the current site**

Run `npm ci && npm run build`, then copy `dist/` to a folder outside the repo.
Expected: the baseline has `index.html`, `hire/index.html`, and `sitemap-index.xml`.

- [ ] **Step 3: Install**

```bash
npm i astro@^7.5.0 @astrojs/cloudflare@^14.4.11
npm i -D wrangler@^4.173.1 typescript@^6 @astrojs/check
```

- [ ] **Step 4: Configure Astro**

In `astro.config.mjs`, keep existing settings and add `output: 'server'`, `session: false`, `trailingSlash: 'always'`, and `adapter: cloudflare({ imageService: 'passthrough' })`. Add `export const prerender = true` to `hire.astro` frontmatter.

- [ ] **Step 5: Create `wrangler.jsonc`**

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  // Staging only. Production is added in Phase 6.
  "name": "rahmattomy-staging",
  "main": "@astrojs/cloudflare/entrypoints/server",
  "compatibility_date": "2026-12-01",
  "workers_dev": true,
  "preview_urls": false,
  "assets": { "binding": "ASSETS" },
  "vars": { "SITE_ENV": "staging" }
}
```

If the local runtime rejects the date, use the newest one it supports.

- [ ] **Step 6: Add scripts and ignores**

Scripts: `"types": "wrangler types"` and `"check": "wrangler types && astro check"`. Add `.wrangler/`, `.dev.vars`, and `worker-configuration.d.ts` to `.gitignore`.

- [ ] **Step 7: Verify**

Run `npm run check && npm run build`. Expected: no errors, with static files in `dist/client/`. If the adapter uses another folder, use that path in Task 3.

Run `npm run preview`, then compare `/` and `/hire/` with the baseline. Expected: same visible content, title, and meta tags; only generated asset names or the generator version may differ. `/resume/Rahmat%20Tomy%20-%20Full%20Stack%20Developer.pdf` and `/sitemap-index.xml` return 200, and the sitemap lists both pages. The build output's Wrangler config has no KV or Images binding.

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "feat: run site on Cloudflare Workers"
```

---

### Task 2: Hono entrypoint and sample API

**Files:**
- Create: `src/worker.ts`, `src/server/app.ts`, `src/server/api/public.ts`, `src/server/app.test.ts`, `vitest.config.ts`
- Modify: `wrangler.jsonc`, `package.json`

**Interfaces:**
- Consumes: the `Env` type from Task 1.
- Produces: `createApp(renderSite: RenderSite): Hono<{ Bindings: Env }>`, where `type RenderSite = (request: Request, env: Env, ctx: ExecutionContext) => Promise<Response>`; `publicApi`, a Hono router mounted at `/api/public`; `npm test`.

`renderSite` is injected because Astro's handler cannot load outside the Workers runtime.

- [ ] **Step 1: Install**

```bash
npm i hono@^5.0.1
npm i -D vitest@^5.1.2
```

Add the script `"test": "vitest run"`. `vitest.config.ts` uses the `node` environment and includes `src/**/*.test.ts`.

- [ ] **Step 2: Write the failing tests** in `src/server/app.test.ts`

```ts
import { expect, test, vi } from 'vitest';
import { createApp } from './app';

const ctx = { waitUntil() {}, passThroughOnException() {}, props: {} } as unknown as ExecutionContext;
const assets = { fetch: vi.fn(async () => new Response('cms')) };
const env = { SITE_ENV: 'staging', ASSETS: assets } as unknown as Env;
const site = async () => new Response('astro');
const get = (path: string, render = site, e = env) =>
	createApp(render).fetch(new Request(`https://example.com${path}`), e, ctx);

test('health returns ok', async () => {
	const res = await get('/api/public/health');
	expect(res.status).toBe(200);
	expect(await res.json()).toEqual({ status: 'ok' });
});

test.each(['/api', '/api/nope', '/api/public/nope'])('%s returns JSON 404', async (path) => {
	const res = await get(path);
	expect(res.status).toBe(404);
	expect(await res.json()).toEqual({ error: { code: 'not_found', message: 'Not found' } });
});

test.each(['/', '/hire/', '/apiary'])('%s goes to Astro', async (path) => {
	expect(await (await get(path)).text()).toBe('astro');
});

test('exceptions do not leak details', async () => {
	const res = await get('/', async () => { throw new Error('secret detail'); });
	expect(res.status).toBe(500);
	expect(await res.json()).toEqual({ error: { code: 'internal_error', message: 'Something went wrong' } });
});

test('only non-production responses are noindex', async () => {
	expect((await get('/')).headers.get('x-robots-tag')).toBe('noindex');
	const production = { ...env, SITE_ENV: 'production' } as unknown as Env;
	expect((await get('/', site, production)).headers.get('x-robots-tag')).toBeNull();
});
```

- [ ] **Step 3: Run `npm test`**

Expected: FAIL, `./app` not found.

- [ ] **Step 4: Implement `createApp` and `publicApi`**

Log exceptions with `console.error` before returning the generic error.

- [ ] **Step 5: Run `npm test`**

Expected: PASS.

- [ ] **Step 6: Connect the entrypoint**

`src/worker.ts` default-exports `createApp(handle)`, using `handle` from `@astrojs/cloudflare/handler`. Set `"main": "./src/worker.ts"` in `wrangler.jsonc`, plus `"run_worker_first": ["/api/*"]` under `assets`.

- [ ] **Step 7: Verify in the real runtime**

Run `npm run check && npm run build && npm run preview`. Expected: `/` and `/hire/` still match the baseline, `/api/public/health` returns `{"status":"ok"}`, and `/api/nope` returns JSON 404. Repeat the two API checks under `astro dev --background`, then run `astro dev stop`.

If Hono 5 fails here, install `hono@^4.13.23` and rerun Steps 5 and 7.

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "feat: add Hono API to Worker"
```

---

### Task 3: Empty CMS at `/admin/`

**Files:**
- Create: `cms/index.html`, `cms/vite.config.ts`, `cms/src/main.tsx`, `cms/src/App.tsx`, `cms/src/styles.css`
- Modify: `src/server/app.ts`, `src/server/app.test.ts`, `package.json`, `tsconfig.json`

**Interfaces:**
- Consumes: `createApp` from Task 2, and the `ASSETS` binding.
- Produces: `npm run dev:cms`; `npm run build` now builds the site, then the CMS.

- [ ] **Step 1: Add failing tests** to `src/server/app.test.ts`

```ts
test.each(['/admin/projects', '/admin/projects/1'])('%s loads the CMS', async (path) => {
	assets.fetch.mockClear();
	const res = await get(path);
	expect(await res.text()).toBe('cms');
	const [request] = assets.fetch.mock.calls[0] as unknown as [Request];
	expect(new URL(request.url).pathname).toBe('/admin/');
});

test('missing CMS files return 404', async () => {
	expect((await get('/admin/assets/old.js')).status).toBe(404);
});

test('/administrator goes to Astro', async () => {
	expect(await (await get('/administrator')).text()).toBe('astro');
});
```

- [ ] **Step 2: Run `npm test`**

Expected: the `/admin/projects` and missing-file tests FAIL.

- [ ] **Step 3: Add the `/admin/*` fallback to `createApp`**

Cloudflare serves existing files before the Worker runs, so this handles only unmatched paths. If the last path segment contains a dot, return 404. Otherwise return `env.ASSETS.fetch` of a `Request` for `/admin/`.

- [ ] **Step 4: Run `npm test`**

Expected: PASS.

- [ ] **Step 5: Create the CMS**

```bash
npm i react@^19 react-dom@^19
npm i -D vite@^8.4.1 @vitejs/plugin-react@^6 @types/react@^19 @types/react-dom@^19
```

- `vite.config.ts`: root `cms/`, base `/admin/`, React and Tailwind plugins, output `dist/client/admin`, and a dev proxy from `/api` to `http://localhost:4321`.
- `App.tsx`: heading `Portfolio CMS`, then `API: ok` or `API: unavailable` from `/api/public/health`.
- `index.html`: title `Portfolio CMS`, with a `noindex` robots meta tag.
- `tsconfig.json`: add `"compilerOptions": { "jsx": "react-jsx" }`.
- Scripts: `"dev:cms": "vite --config cms/vite.config.ts"` and `"build": "astro build && vite build --config cms/vite.config.ts"`. The order matters: Astro clears `dist/`.

- [ ] **Step 6: Verify**

Run `npm run check && npm test && npm run build && npm run preview`. Expected: `/admin/` and `/admin/projects/1` show `Portfolio CMS` and `API: ok`; `/admin/assets/old.js` returns 404; `/` still matches the baseline.

With `astro dev --background` running, `npm run dev:cms` also shows `API: ok`.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat: add CMS app shell"
```

---

### Task 4: Deploy staging and lock it

**Files:**
- Modify: `package.json`, `README.md`, `CLAUDE.md`

**Interfaces:**
- Consumes: the build from Task 3.
- Produces: `npm run deploy:staging`; the staging URL.

The site owner does Steps 2 and 4: they need their Cloudflare account.

- [ ] **Step 1: Add the script**

`"deploy:staging": "npm test && npm run check && npm run build && wrangler deploy"`

- [ ] **Step 2 (owner): Sign in**

Run `npx wrangler login` and approve it in the browser. Choose a `workers.dev` subdomain if asked.

- [ ] **Step 3: Deploy**

Confirm with the owner, then run `npm run deploy:staging`. Expected: a `https://rahmattomy-staging.<subdomain>.workers.dev` URL, with only `ASSETS` and `SITE_ENV` listed as bindings.

- [ ] **Step 4 (owner): Lock it immediately**

The URL is public until this is done. In the Cloudflare dashboard: **Workers & Pages > rahmattomy-staging > Access > Protect this Worker behind Access > All traffic**. Allow only the owner, then select **Apply Access**.

- [ ] **Step 5: Verify**

- Without signing in (`curl -sI`): `/`, `/hire/`, `/admin/`, and `/api/public/health` all redirect to Access login or are denied.
- Signed in: the site looks like rahmattomy.com on mobile and desktop, and `/admin/` shows `API: ok`.
- In the Worker's metrics, record CPU time for `/` against the 10 ms limit.
- `https://rahmattomy.com` still works and is still on GitHub Pages.

- [ ] **Step 6: Document and commit**

Add local development, `dev:cms`, test, and staging commands to `README.md`. In `CLAUDE.md`, note that `main` still deploys to GitHub Pages while `cloudflare-cms` deploys manually to Cloudflare staging.

```bash
git add -A && git commit -m "docs: add Cloudflare staging workflow"
```

## Phase 1 is done when

- Tests, type check, and build pass.
- Staging serves the unchanged site, the sample API, and the empty CMS, all behind Access.
- The live site is untouched.
