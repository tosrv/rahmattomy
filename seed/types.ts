import type { SectionKey } from '../src/data/types.ts';

export interface SeedProject {
	slug: string;
	title: string;
	subtitle: string;
	description: string;
	tags: string[];
	image: string;
	preview: string;
	demo: string;
	repo: string;
	category: string;
	featured: boolean;
	status: 'draft' | 'published';
	publishedAt: string;
}

export interface SeedCaseStudy {
	slug: string;
	projectSlug: string;
	title: string;
	summary: string;
	status: 'draft' | 'published';
	publishedAt: string;
	/** Markdown */
	sections: Partial<Record<SectionKey, string>>;
}

export interface SeedExperience {
	company: string;
	role: string;
	location: string;
	startMonth: string;
	endMonth?: string;
	highlights: string[];
	tags?: string[];
}
