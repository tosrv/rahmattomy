// Public content, as pages and the public API see it.

export interface Link {
	label: string;
	href: string;
}

export interface Seo {
	title: string;
	description: string;
}

export interface Profile {
	name: string;
	role: string;
	biographyHtml: string;
	image?: string;
	email: string;
	location: string;
	resumeUrl?: string;
	socialLinks: Link[];
}

export interface GalleryImage {
	src: string;
	alt: string;
	width?: number;
	height?: number;
}

export interface Project {
	slug: string;
	title: string;
	subtitle?: string;
	description: string;
	category?: string;
	tags: string[];
	year?: number;
	image?: string;
	preview?: string;
	demo?: string;
	repo?: string;
	featured: boolean;
	publishedAt: string;
	seo: Seo;
}

export const caseStudySections = [
	['context', 'Context and background'],
	['problem', 'Problem statement'],
	['constraints', 'Constraints'],
	['investigation', 'Investigation'],
	['decisions', 'Technical decisions'],
	['architecture', 'Architecture'],
	['implementation', 'Implementation'],
	['results', 'Results'],
	['tradeoffs', 'Tradeoffs'],
	['lessons', 'Lessons learned'],
] as const;

export type SectionKey = (typeof caseStudySections)[number][0];

export interface CaseStudy {
	slug: string;
	projectSlug: string;
	projectTitle: string;
	title: string;
	summary: string;
	/** Falls back to the project's image. */
	cover?: string;
	sections: { key: SectionKey; title: string; html: string }[];
	publishedAt: string;
	seo: Seo;
}

export interface Experience {
	company: string;
	role: string;
	location: string;
	/** YYYY-MM */
	startMonth: string;
	/** YYYY-MM. Missing means current. */
	endMonth?: string;
	descriptionHtml: string;
	tags: string[];
}

export interface SkillGroup {
	category: string;
	skills: string[];
}

export interface Post {
	slug: string;
	title: string;
	excerpt: string;
	html: string;
	category?: string;
	tags: string[];
	cover?: string;
	publishedAt: string;
	seo: Seo;
}
