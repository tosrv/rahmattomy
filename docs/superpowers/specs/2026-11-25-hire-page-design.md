# Homepage UI/UX polish + `/hire` page — Design

Date: 2026-11-25 · Size: small-to-medium change (short design)

## Intent

The site should build an online presence and make Rahmat credible as a web developer who earns money from it — paying clients, not only recruiters. First offer: fast, static company-profile websites (no CMS), aimed at international clients, to collect first testimonials.

## Goals

- Homepage stays a **personal** portfolio, polished per the UI/UX review.
- Visitors can tell Rahmat takes on client work, and reach a dedicated sales page.
- New `/hire` page sells the company-profile service to overseas clients and ends in a quote request.

## Non-goals

- No prices or packages anywhere (user's decision).
- No CMS, backend, or form service. Contact stays static.
- Building demo company-profile sites for fictional businesses is a separate, later project.
- No separate brand or domain.

## Anti-goals

- The homepage turning into an agency landing page and losing its personal feel.
- Copy that sounds junior ("continuously learning") or generic ("I build websites").

## Approaches considered

- **A. Personal site + "Work with me" section on the homepage:** one page, but it mixes portfolio and sales.
- **B. Personal homepage + separate `/hire` page (chosen):** keeps the homepage personal and gives a focused page to send to prospects. Trade-off: homepage visitors need a visible signal to find it.
- **C. Separate service brand/domain:** most professional, but weak without testimonials and means two sites to maintain. Revisit later.

## Homepage changes (`/`)

1. Match the navbar order to the section order (Work currently renders before Projects; put Projects first, since it's the strongest proof).
2. Rewrite the hero tagline: confident, outcome-focused, no italic quote styling.
3. Remove duplication: social links appear once in the hero and once in the footer, and the email isn't repeated three times.
4. Add "Available for projects →" in the hero and "Hire me" in the navbar, both linking to `/hire`.
5. SEO: a real meta description and an Open Graph image.
6. About: fix the paragraph that breaks mid-sentence, and align the skills with the hero stack (add Go).

## `/hire` page

English, same visual language as the homepage (neutral palette, Satoshi, dark mode, same Navbar/Footer/ScrollToTop). Sections:

1. **Hero:** the service in one line (fast, modern company websites for small businesses), a short sub-line, and a primary "Get a quote" CTA.
2. **What you get:** responsive, fast (Lighthouse-level performance), SEO basics, custom design, deployed on your domain.
3. **How it works:** 3–4 steps (brief → design → revisions → live).
4. **Time zone as a feature:** UTC+7, async-friendly, with an overlap/turnaround promise.
5. **Work samples:** existing projects for now, with structure ready for company-profile samples later.
6. **FAQ:** what affects cost, timeline, revisions, hosting/domain, payment.
7. **CTA:** "Get a quote". A mailto link with a prefilled subject, plus an optional booking-call link, and a promise to reply within 24 hours.

All copy lives in `src/data/` (e.g. a new `hire.ts`), following the existing pattern.

## Builder's calls (flagged for review)

- The quote CTA is a mailto with a prefilled subject. The booking link (Cal.com/Calendly) is an optional field in data, and is hidden if empty.
- Turnaround and reply-time promises use placeholder values (e.g. "7 days", "24h") that Rahmat must confirm.
- The OG image is a simple static image in `public/`.
- `/hire` is included in the sitemap automatically.
