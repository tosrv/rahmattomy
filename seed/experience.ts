import type { SeedExperience } from './types.ts';

export const experience: SeedExperience[] = [
	{
		company: 'PT Pionir Cipta Mulia',
		role: 'Full Stack Developer',
		location: 'Jakarta Raya, Indonesia',
		startMonth: '2026-08',
		highlights: [
			'Rebuilt a B2B export-import corporate website with product catalog, multilingual content, and customer inquiries.',
			'Built and maintained a WooCommerce store for a cosmetics brand, plus internal agency and portfolio sites with custom WordPress themes.',
		],
	},
	{
		company: 'PT Amal Bencana Rakyat Indonesia',
		role: 'Full Stack Developer',
		location: 'Jakarta Selatan, Indonesia',
		startMonth: '2026-05',
		endMonth: '2026-08',
		highlights: [
			'Developed internal HR applications (attendance, payroll) and responsive corporate websites using a multilingual headless CMS.',
			'Deployed and managed a self-hosted Mailcow mail server, including SPF, DKIM, and DMARC DNS configuration.',
		],
		tags: ['Next.js', 'Headless CMS', 'Mailcow', 'DNS (SPF/DKIM/DMARC)', 'Linux'],
	},
];
