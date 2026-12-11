import { caseStudies } from '../../data/case-studies';
import { experience } from '../../data/experience';
import { posts } from '../../data/posts';
import { projects } from '../../data/projects';
import { skillGroups } from '../../data/skills';
import type { ContentData, Publishable } from '../../data/types';

/** Public content. Methods are async because Phase 3 reads from D1. */
export function createContent(data: ContentData, now: () => Date) {
	const isPublic = (item: Publishable) => item.status === 'published' && new Date(item.publishedAt) <= now();

	const getProjects = async () => data.projects.filter(isPublic);

	const getCaseStudies = async () => {
		const projectSlugs = new Set((await getProjects()).map((project) => project.slug));
		return data.caseStudies.filter((item) => isPublic(item) && projectSlugs.has(item.projectSlug));
	};

	const getPosts = async () =>
		data.posts.filter(isPublic).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

	return {
		getProjects,
		getFeaturedProjects: async () => (await getProjects()).filter((project) => project.featured),
		getProject: async (slug: string) => (await getProjects()).find((project) => project.slug === slug),
		getCaseStudies,
		getCaseStudy: async (slug: string) => (await getCaseStudies()).find((item) => item.slug === slug),
		getCaseStudyForProject: async (projectSlug: string) =>
			(await getCaseStudies()).find((item) => item.projectSlug === projectSlug),
		getExperience: async () => data.experience,
		getSkillGroups: async () => data.skillGroups,
		getPosts,
		getPost: async (slug: string) => (await getPosts()).find((post) => post.slug === slug),
	};
}

export const content = createContent({ projects, caseStudies, experience, skillGroups, posts }, () => new Date());
