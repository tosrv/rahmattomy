import { describe, expect, test } from 'vitest';
import type { CaseStudy, ContentData, Post, Project } from '../../data/types';
import { createContent } from './content';

const now = '2026-12-11T00:00:00Z';
const past = '2026-12-01T00:00:00Z';
const future = '2026-12-12T00:00:00Z';

const project = (slug: string, over: Partial<Project> = {}): Project => ({
	slug, title: slug, description: '', category: '', tags: [], featured: false, status: 'published', publishedAt: past, ...over,
});
const caseStudy = (slug: string, projectSlug: string): CaseStudy => ({
	slug, projectSlug, title: slug, summary: '', sections: {}, status: 'published', publishedAt: past,
});
const post = (slug: string, publishedAt: string, over: Partial<Post> = {}): Post => ({
	slug, title: slug, excerpt: '', body: '', tags: [], status: 'published', publishedAt, ...over,
});
const make = (over: Partial<ContentData>) =>
	createContent({ projects: [], caseStudies: [], experience: [], skillGroups: [], posts: [], ...over }, () => new Date(now));
const slugs = (items: { slug: string }[]) => items.map((item) => item.slug);

describe('visibility', () => {
	test.each<[string, Partial<Project>, boolean]>([
		['published in the past', {}, true],
		['published exactly now', { publishedAt: now }, true],
		['draft', { status: 'draft' }, false],
		['scheduled', { publishedAt: future }, false],
	])('%s', async (_name, over, visible) => {
		const content = make({ projects: [project('a', over)] });
		expect(slugs(await content.getProjects())).toEqual(visible ? ['a'] : []);
		expect((await content.getProject('a'))?.slug).toBe(visible ? 'a' : undefined);
	});

	test('hidden posts', async () => {
		const content = make({ posts: [post('draft', past, { status: 'draft' }), post('scheduled', future)] });
		expect(await content.getPosts()).toEqual([]);
		expect(await content.getPost('draft')).toBeUndefined();
		expect(await content.getPost('scheduled')).toBeUndefined();
	});

	test('a case study needs a public project', async () => {
		const content = make({
			projects: [project('live'), project('draft', { status: 'draft' })],
			caseStudies: [caseStudy('cs-live', 'live'), caseStudy('cs-draft', 'draft')],
		});
		expect(slugs(await content.getCaseStudies())).toEqual(['cs-live']);
		expect(await content.getCaseStudy('cs-draft')).toBeUndefined();
		expect(await content.getCaseStudyForProject('draft')).toBeUndefined();
		expect((await content.getCaseStudyForProject('live'))?.slug).toBe('cs-live');
	});
});

test('featured projects', async () => {
	const content = make({
		projects: [project('a', { featured: true }), project('b'), project('c', { featured: true, status: 'draft' })],
	});
	expect(slugs(await content.getFeaturedProjects())).toEqual(['a']);
});

test('posts are newest first', async () => {
	const content = make({ posts: [post('old', '2026-01-01T00:00:00Z'), post('new', past)] });
	expect(slugs(await content.getPosts())).toEqual(['new', 'old']);
});
