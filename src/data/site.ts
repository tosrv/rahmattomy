// Central content for the site. Edit text and links here — components only handle layout.

export interface Link {
	label: string;
	href: string;
}

export const seo = {
	title: 'Rahmat Tomy',
	description: 'Rahmat Tomy is a full stack developer in Jakarta building fast, reliable web applications.',
};

export const profile = {
	name: 'Rahmat Tomy Apriliyanto',
	shortName: 'Rahmat Tomy',
	role: 'Full Stack Developer',
	email: 'me@rahmattomy.com',
	location: 'Jakarta Selatan, Indonesia',
	timezone: 'Asia/Jakarta',
	timezoneLabel: 'UTC+7',
};

export const socials: Link[] = [
	{ label: 'GitHub', href: 'https://github.com/tosrv' },
	{ label: 'LinkedIn', href: 'https://linkedin.com/in/rahmat-tomy' },
	{ label: 'Email', href: `mailto:${profile.email}` },
];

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
	cv: { label: 'Download full CV', href: '/resume/Rahmat%20Tomy%20-%20Full%20Stack%20Developer.pdf' },
};

export const about = {
	title: 'About',
	paragraphs: [
		"I'm a developer who enjoys understanding how things work and turning ideas into useful software.",
		'From frontend interfaces to backend services, I build web applications that are practical, reliable, and easy to maintain.',
	],
	skills: ['JavaScript', 'TypeScript', 'Go', 'Node.js', 'React.js', 'Git', 'Linux'],
};

export const contact = {
	title: "Let's work together.",
	description: 'Have a project in mind? Drop me a message.',
};

export const footer = {
	copyright: `${profile.shortName}`,
};
