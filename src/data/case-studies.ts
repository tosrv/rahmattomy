import type { CaseStudy } from './types';

// Drafted from each project's source code and README. Sections that need the
// owner's own account (problem, results, lessons) are left out until written.
export const caseStudies: CaseStudy[] = [
	{
		slug: 'u-short',
		projectSlug: 'u-short',
		title: 'U-Short: a server-rendered URL shortener',
		summary: 'How a small Go server handles short links and QR codes with HTMX, SQLite, and very little JavaScript.',
		status: 'published',
		publishedAt: '2026-12-11T00:00:00Z',
		sections: {
			context: `U-Short turns long URLs into short links and QR codes. Visitors can use it without an account, choose their own alias, and reopen recent links from their history.

The server also counts how often each link is opened, and the home page shows the totals.`,
			decisions: `- **HTML from the server.** Go's built-in \`html/template\` renders every page. HTMX swaps in small pieces, such as the result of shortening a link, without a full reload.
- **SQLite for storage.** The app uses one database file on a persistent volume, so there is no separate database server to run.
- **Random short codes.** Codes are six-character Nano IDs. Shortening the same URL again returns the existing code, unless a custom alias was used.
- **QR codes inside the page.** Each code is created as an image and embedded directly in the response, so nothing extra is stored.`,
			architecture: `Each request passes through three layers:

| Layer | Responsibility |
|---|---|
| Handler | Reads the request and renders the HTML |
| Service | Validates URLs and applies the short link rules |
| Repository | Reads and writes SQLite through GORM |

The chi router connects URLs to handlers. The app runs on Fly.io in Singapore on a machine with 256 MB of memory, which stops when idle and starts again on demand.`,
			implementation: `**Creating a link.** The service accepts only \`http\` and \`https\` URLs with a real domain. If a custom alias is taken, the visitor sees an error. Otherwise the new link is saved and HTMX places the result on the page.

**Opening a link.** The server looks up the code and redirects. The click is counted in the background, so the visitor does not wait for the database update.

**Deploying.** A multi-stage Docker build compiles Tailwind and the Go program. The final image holds only the program, templates, and static files.`,
		},
	},
	{
		slug: 'yellow-store',
		projectSlug: 'yellow-store',
		title: 'Yellow Store: payments, stock, and order updates',
		summary: 'How a Next.js shoe store handles bank transfers, stock, and live order status with Midtrans and Supabase.',
		status: 'published',
		publishedAt: '2026-12-11T00:00:00Z',
		sections: {
			context: `Yellow Store is a demo shoe store covering the whole purchase: browsing, cart, shipping cost, payment, invoice, and order status. Staff manage products and orders in a separate dashboard.

Payments run in Midtrans's sandbox, so no real money changes hands.`,
			decisions: `- **Supabase as the backend.** It provides the database, sign-in by email or Google, and live updates.
- **Bank transfer through the Midtrans API.** The store builds its own payment screen and shows the virtual account number, instead of using Midtrans's hosted page.
- **Stock changes in the database.** A database function handles a successful payment, so order, stock, and cart are updated together.
- **Cart kept in the browser.** Zustand saves the cart to local storage, so it survives a page reload.`,
			architecture: `| Part | Responsibility |
|---|---|
| Next.js pages | Store, checkout, and dashboard |
| Next.js API routes | Payments, shipping cost, and email |
| Supabase | Data, sign-in, and live updates |
| Midtrans | Bank transfer payments |
| RajaOngkir | Shipping cost from JNE |`,
			implementation: `**Confirming payment.** Midtrans calls the store when a payment changes. The store checks the message's SHA-512 signature before trusting it, and ignores orders already marked as paid. If stock has run out, the order is marked as failed.

**Live order status.** The browser subscribes to order changes in Supabase, so the status updates without a refresh. In the dashboard, staff also see a notification when a payment arrives.

**Email.** Supabase calls an email route when an order changes. The route requires a secret key and skips changes that do not affect the status.`,
		},
	},
];
