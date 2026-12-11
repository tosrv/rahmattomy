// Site copy that is not managed in the CMS.

import type { Link } from './types';

export const seo = {
	title: 'Rahmat Tomy',
	description: 'Rahmat Tomy is a full stack developer in Jakarta building fast, reliable web applications.',
};

export const site = {
	shortName: 'Rahmat Tomy',
	timezone: 'Asia/Jakarta',
	timezoneLabel: 'UTC+7',
};

export const navLinks: Link[] = [
	{ label: 'Projects', href: '/projects/' },
	{ label: 'Experience', href: '/experience/' },
	{ label: 'Blog', href: '/blog/' },
	{ label: 'About', href: '/about/' },
	{ label: 'Contact', href: '/contact/' },
];

export const footerLinks: Link[] = [
	{ label: 'Case studies', href: '/case-studies/' },
	{ label: 'Skills', href: '/skills/' },
];

export const hireCta: Link = { label: 'Hire me', href: '/hire/' };

export const hero = {
	greeting: 'Hi, I am',
	stack: ['Express.js', 'React.js', 'Next.js', 'Go', 'PostgreSQL'],
	tagline:
		'I build fast, reliable web applications, from clean interfaces to solid backends.',
	primaryCta: { label: 'View Projects', href: '#projects' },
	secondaryCta: 'Work with me',
};

export const projectsSection = {
	title: 'Selected Projects',
};

export const workSection = {
	title: 'Work Experience',
	currentLabel: 'Current',
	cvLabel: 'Download full CV',
};

export const about = {
	title: 'About',
};

export const contact = {
	title: "Let's work together.",
	description: 'Have a project in mind? Drop me a message.',
};

export const footer = {
	copyright: site.shortName,
};
