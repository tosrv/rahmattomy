# CMS shadcn/ui Restyle Plan

> For agentic workers: execute inline with superpowers:executing-plans. Behaviour must not change: the existing CMS tests are the safety net and stay green after every task. One reviewer subagent at the end.

**Goal:** the CMS uses shadcn/ui components and layout, with no change in behaviour.

**Spec:** `docs/superpowers/specs/2026-12-14-cms-shadcn-design.md`.

## Global Constraints

- Only `cms/` changes, plus config needed for the `@/` alias (`cms/vite.config.ts`, `tsconfig.json`, `vitest.config.ts`). The public site's CSS and pages stay untouched; `src/styles/prose.css` keeps working in both.
- shadcn's Tailwind tokens must not leak into the public site: they live in `cms/src/styles.css` only.
- Tests may change how they find elements (roles, labels), never what they assert about behaviour. Each such change is noted in the ledger.
- Run `npm test`, `npm run check`, `npm run build`, `npm run check:site` before each commit; read the output.
- No em dashes in UI copy. Deploy to staging and push need the user's approval.

## Tasks

### Task 1: shadcn setup
- [ ] `@/` alias to `cms/src` in Vite, TypeScript and Vitest; `components.json` in `cms/`.
- [ ] `npx shadcn init` (neutral, CSS variables), then add: button, input, textarea, label, checkbox, radio-group, card, table, badge, dialog, alert-dialog, alert, tabs, accordion, sidebar, breadcrumb, separator, skeleton, sonner, tooltip.
- [ ] Check `npm run build` and that the public site's CSS output is unchanged (compare the built CSS file for the site before and after).

### Task 2: Layout and dashboard
- [ ] Sidebar with Lucide icons, active state, email and Sign out in the footer, mobile trigger; top bar with breadcrumb from the route.
- [ ] Dashboard: stat Cards, "Recently edited" Card, Skeleton while loading, Alert on error. Toaster mounted once.

### Task 3: Lists
- [ ] ResourceList on shadcn Table: Badge for status, icon buttons with accessible names for reorder, Button for "New", empty state and Skeleton.

### Task 4: Form shell and basic fields
- [ ] ResourceForm: two-column grid on wide screens, Cards for groups (resources get a `group` per field: main, side), sticky action bar with Save and Delete.
- [ ] Field: Input, Textarea, Label, Checkbox, RadioGroup (publish), native select with shadcn styles, error text with `aria-describedby` kept.
- [ ] Delete uses AlertDialog (keeps the extra warning line); "Saved." becomes a toast; errors use Alert.

### Task 5: Rich fields
- [ ] MarkdownInput on Tabs (Write, Preview), the textarea stays mounted.
- [ ] Case study sections on Accordion, open when filled.
- [ ] Links, tags, SEO (counters), gallery and media fields on shadcn parts; MediaPicker on shadcn Dialog.

### Task 6: Media library
- [ ] Card grid, Button-styled upload, AlertDialog for delete, toast for saved alt text.

### Task 7: Check and deploy (deploy needs approval)
- [ ] Screenshots at 1280 px and 390 px of dashboard, a list, project form, case study form and media; no console errors.
- [ ] Reviewer subagent; fix findings; with approval, `npm run deploy:staging` and push.
