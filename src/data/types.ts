export interface Publishable { status: 'draft' | 'published'; publishedAt: string } // ISO 8601 UTC
export interface Project extends Publishable {
	slug: string; title: string; subtitle?: string; description: string; category: string;
	tags: string[]; year?: number; image?: string; preview?: string; demo?: string; repo?: string; featured: boolean;
}
export const caseStudySections = [
	['context', 'Context and background'], ['problem', 'Problem statement'], ['constraints', 'Constraints'],
	['investigation', 'Investigation'], ['decisions', 'Technical decisions'], ['architecture', 'Architecture'],
	['implementation', 'Implementation'], ['results', 'Results'], ['tradeoffs', 'Tradeoffs'], ['lessons', 'Lessons learned'],
] as const;
export type SectionKey = (typeof caseStudySections)[number][0];
export interface CaseStudy extends Publishable {
	slug: string; projectSlug: string; title: string; summary: string; sections: Partial<Record<SectionKey, string>>;
}
export interface Experience {
	company: string; role: string; location: string; startMonth: string; endMonth?: string; // YYYY-MM
	highlights: string[]; tags?: string[];
}
export interface SkillGroup { category: string; skills: string[] }
export interface Post extends Publishable {
	slug: string; title: string; excerpt: string; body: string; category?: string; tags: string[]; cover?: string;
}
export interface ContentData {
	projects: Project[]; caseStudies: CaseStudy[]; experience: Experience[]; skillGroups: SkillGroup[]; posts: Post[];
}
