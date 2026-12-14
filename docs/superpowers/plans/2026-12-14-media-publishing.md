# Phase 5: Media and Publishing Implementation Plan

> For agentic workers: execute inline with superpowers:executing-plans. TDD for every server task (red, then green). One reviewer subagent at the end of the phase.

**Goal:** Upload images to R2 from the CMS, edit case studies, set SEO fields, and finish the draft and publish flow, so Phase 5 of the spec is done end to end on staging.

**Spec:** `docs/superpowers/specs/2026-12-11-cloudflare-portfolio-cms-design.md` (Uploads, Publishing rules, Phase 5).

## Global Constraints

- Branch `cloudflare-cms` only. Never push to `main`. Work in WSL `~/rahmattomy`.
- `npm test`, `npm run check`, `npm run build`, `npm run check:site` before each commit that touches server code.
- No schema rebuild migrations. `media.path` keeps holding the public URL: seeded files stay `/projects/...`, uploads get `/media/<random>.<ext>`, and the R2 key is the part after `/media/`.
- Uploads: JPEG, PNG, WebP, GIF only, max 5 MB, type sniffed from the first bytes, never trusted from the name or Content-Type. SVG rejected. Random keys.
- Free plan: 10 ms CPU. No image processing in the Worker: resizing happens in the browser, the Worker only reads width and height from the file header.
- No em dashes in UI copy. Creating the R2 bucket, deploy and push need user approval.

## Review Focus

- Upload validation cannot be bypassed (sniffing, size before reading the whole body, key cannot contain `/` or `..`).
- `/media/*` serves only R2 objects, with `X-Content-Type-Options: nosniff` and the stored content type; no directory listing; 404 for unknown keys.
- Media delete refuses while referenced by a foreign key or by Markdown text in posts, case studies, experience or profile.
- Case study public rule (its project must be public too) still holds after edits.

## Tasks

### Task 1: R2 binding and `/media/*`
- [ ] `wrangler.jsonc`: `r2_buckets [{binding: MEDIA, bucket_name: rahmattomy-staging-media}]`; add `/media/*` to `run_worker_first`. Local dev uses Miniflare's emulated bucket.
- [ ] Tests: GET `/media/<key>` streams the object with its content type, long immutable cache, ETag, 304 on `If-None-Match`; unknown key 404; HEAD works.

### Task 2: Upload, alt text, delete API
- [ ] `src/server/media/sniff.ts`: detect type and read width/height for JPEG, PNG, WebP (VP8, VP8L, VP8X) and GIF. Tests with tiny real files and with a renamed SVG/HTML (rejected).
- [ ] `POST /api/admin/media` (multipart, field `file`, optional `alt`): 413 over 5 MB (checked from Content-Length and file size), 422 for unknown type, puts to R2 then inserts the row; if the insert fails the object is deleted.
- [ ] `PUT /api/admin/media/:id` updates alt text. `DELETE /api/admin/media/:id`: 409 `in_use` when a foreign key or any Markdown (`posts.markdown`, case study sections, `experiences.description`, `profile.biography`) contains its path; otherwise deletes the row, then the R2 object. Seeded files outside R2 can be deleted from the library but nothing is removed from `public/`.

### Task 3: Case studies API
- [ ] CRUD at `/api/admin/case-studies`: project (one case study per project, 409 when taken), title, slug, summary, cover, ten sections as Markdown rendered on save, publishing, SEO.
- [ ] Tests: section HTML rendered, unknown section key rejected, case study of a draft project stays hidden publicly even when published.

### Task 4: Publishing polish (server)
- [ ] Post create runs the post insert and tag insert in one batch (Phase 4 deferred minor).
- [ ] Project gallery: `galleryIds` on the project input, replaced in one batch like post tags; shown on the project page under the main image with alt text.
- [ ] SEO fields accepted on projects, posts and case studies (title max 70, description max 160).

### Task 5: Media library and uploads in the CMS
- [ ] Media screen: grid with thumbnails, alt text editing, delete with the in-use message, upload button with progress and errors.
- [ ] Browser resize before upload: JPEG/PNG/WebP over 2000 px are scaled down and encoded to WebP at 0.85 with canvas; GIF uploads as is. Tests for the size decision logic.
- [ ] Media picker shows thumbnails and can upload a new image in place.

### Task 6: Case study editor and SEO fields
- [ ] Case studies list and form: project picker, ten Markdown sections in fixed order (collapsed when empty), publishing, SEO.
- [ ] SEO group on project, post and case study forms with character counters and a note on the fallback.
- [ ] Gallery field on projects: add from the library, reorder, remove.

### Task 7: Draft and publish flow in the CMS
- [ ] "View on site" link for public items; "Not public yet" note for drafts and scheduled items.
- [ ] Warning when the slug of a published item changes ("The old address will stop working").
- [ ] Delete confirm for projects names the case study and gallery that go with it.
- [ ] Markdown preview gets the site's prose styles and the Phase 4 accessibility fixes (pressed state, alert role).

### Task 8: Staging (needs approval)
- [ ] With approval: `npx wrangler r2 bucket create rahmattomy-staging-media`.
- [ ] `npm run deploy:staging`; check `/media/*` stays behind Access on staging; user uploads an image, uses it as a project thumbnail and in a post, sees it on the public page, then tries to delete it (refused while in use).
- [ ] Final reviewer subagent; fix findings; push after approval.
