import type { SeedProject } from './types.ts';

export const projects: SeedProject[] = [
	{
		slug: 'u-short',
		title: 'U-Short',
		subtitle: 'URL Shortener & QR Code Generator',
		description:
			'A fast, minimalist URL shortener and QR code generator built with Golang, using server-side rendering and HTMX for zero-reload interactions with low memory overhead.',
		tags: ['Golang', 'SQLite', 'HTMX', 'Tailwind CSS'],
		image: '/projects/u-short.webp',
		preview: '/projects/u-short-preview.webp',
		demo: 'https://u-short.fly.dev',
		repo: 'https://github.com/tosrv/u-short',
		category: 'Web application',
		featured: true,
		status: 'published',
		publishedAt: '2026-11-25T00:00:00Z',
	},
	{
		slug: 'yellow-store',
		title: 'Yellow Store',
		subtitle: 'Mini E-Commerce System',
		description:
			'A full-featured store with Midtrans payment gateway webhook handlers, real-time inventory decrementing, and an authenticated admin dashboard for order fulfillment.',
		tags: ['Next.js', 'Midtrans', 'Supabase', 'Tailwind CSS', 'shadcn/ui'],
		image: '/projects/yellow-store.webp',
		preview: '/projects/yellow-store-preview.webp',
		demo: 'https://yellowstore-mu.vercel.app',
		repo: 'https://github.com/tosrv/Mini-Store',
		category: 'Web application',
		featured: true,
		status: 'published',
		publishedAt: '2026-11-25T00:00:00Z',
	},
];
