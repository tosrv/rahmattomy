import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import * as schema from '../db/schema';
import { createTestDb } from '../db/test-db';
import { createContent } from './content';

const now = '2026-12-11T00:00:00.000Z';
const past = '2026-12-01T00:00:00.000Z';
const future = '2026-12-12T00:00:00.000Z';

let testDb: Awaited<ReturnType<typeof createTestDb>>;
let content: ReturnType<typeof createContent>;

beforeAll(async () => {
	testDb = await createTestDb();
	content = createContent(testDb.db, () => new Date(now));
});
afterAll(() => testDb.dispose());

beforeEach(async () => {
	const { postTags, tags, posts, projectImages, caseStudies, projects, profile, experiences, skills, categories, media } = schema;
	for (const table of [postTags, tags, posts, projectImages, caseStudies, projects, profile, experiences, skills, categories, media]) {
		await testDb.db.delete(table);
	}
});

const addMedia = async (path: string) =>
	(await testDb.db.insert(schema.media).values({ path, filename: path, mimeType: 'image/webp', size: 1 }).returning())[0].id;

const addProject = async (slug: string, over: Partial<typeof schema.projects.$inferInsert> = {}) =>
	(
		await testDb.db
			.insert(schema.projects)
			.values({ slug, title: slug, description: `${slug} description`, tech: [], status: 'published', publishedAt: past, ...over })
			.returning()
	)[0].id;

const addCaseStudy = (slug: string, projectId: number, over: Partial<typeof schema.caseStudies.$inferInsert> = {}) =>
	testDb.db
		.insert(schema.caseStudies)
		.values({ slug, projectId, title: slug, summary: `${slug} summary`, sections: {}, status: 'published', publishedAt: past, ...over });

const addPost = async (slug: string, over: Partial<typeof schema.posts.$inferInsert> = {}) =>
	(
		await testDb.db
			.insert(schema.posts)
			.values({ slug, title: slug, excerpt: `${slug} excerpt`, markdown: '', html: '', status: 'published', publishedAt: past, ...over })
			.returning()
	)[0].id;

const slugs = (items: { slug: string }[]) => items.map((item) => item.slug);

describe('visibility', () => {
	test.each<[string, { status?: 'draft'; publishedAt?: string | null }, boolean]>([
		['published in the past', {}, true],
		['published exactly now', { publishedAt: now }, true],
		['draft', { status: 'draft' }, false],
		['scheduled', { publishedAt: future }, false],
		['published without a date', { publishedAt: null }, false],
	])('%s', async (_name, over, visible) => {
		const projectId = await addProject('live');
		await addProject('a', over);
		await addCaseStudy('cs', projectId, over);
		await addPost('p', over);

		expect(slugs(await content.getProjects()).includes('a')).toBe(visible);
		expect((await content.getProject('a'))?.slug).toBe(visible ? 'a' : undefined);
		expect(slugs(await content.getCaseStudies())).toEqual(visible ? ['cs'] : []);
		expect((await content.getCaseStudy('cs'))?.slug).toBe(visible ? 'cs' : undefined);
		expect((await content.getCaseStudyForProject('live'))?.slug).toBe(visible ? 'cs' : undefined);
		expect(slugs(await content.getPosts())).toEqual(visible ? ['p'] : []);
		expect((await content.getPost('p'))?.slug).toBe(visible ? 'p' : undefined);
	});

	test('a case study needs a public project', async () => {
		await addCaseStudy('cs', await addProject('hidden', { status: 'draft' }));
		expect(await content.getCaseStudies()).toEqual([]);
		expect(await content.getCaseStudy('cs')).toBeUndefined();
		expect(await content.getCaseStudyForProject('hidden')).toBeUndefined();
	});
});

describe('projects', () => {
	test('optional fields are undefined when empty', async () => {
		await addProject('a');
		expect(await content.getProject('a')).toStrictEqual({
			slug: 'a',
			title: 'a',
			subtitle: undefined,
			description: 'a description',
			category: undefined,
			tags: [],
			year: undefined,
			image: undefined,
			preview: undefined,
			demo: undefined,
			repo: undefined,
			featured: false,
			publishedAt: past,
			seo: { title: 'a', description: 'a description' },
			gallery: [],
		});
	});

	test('includes images, category, links, and SEO', async () => {
		const [category] = await testDb.db.insert(schema.categories).values({ name: 'Web', slug: 'web', kind: 'project' }).returning();
		await addProject('a', {
			thumbnailId: await addMedia('/still.webp'),
			previewId: await addMedia('/moving.webp'),
			categoryId: category.id,
			tech: ['Go'],
			liveUrl: 'https://a.test',
			repoUrl: 'https://b.test',
			seoTitle: 'SEO title',
			seoDescription: 'SEO description',
		});
		expect(await content.getProject('a')).toMatchObject({
			image: '/still.webp',
			preview: '/moving.webp',
			category: 'Web',
			tags: ['Go'],
			demo: 'https://a.test',
			repo: 'https://b.test',
			seo: { title: 'SEO title', description: 'SEO description' },
		});
	});

	test('blank SEO fields fall back', async () => {
		await addProject('a', { seoTitle: '', seoDescription: '' });
		expect((await content.getProject('a'))?.seo).toEqual({ title: 'a', description: 'a description' });
	});

	test('follow their sort order, and featured ones can be listed alone', async () => {
		await addProject('second', { sortOrder: 2, featured: true });
		await addProject('first', { sortOrder: 1 });
		expect(slugs(await content.getProjects())).toEqual(['first', 'second']);
		expect(slugs(await content.getFeaturedProjects())).toEqual(['second']);
	});

	test('odd slugs find nothing', async () => {
		await addProject('a');
		expect(await content.getProject("' OR 1=1 --")).toBeUndefined();
	});
});

describe('case studies', () => {
	test('show only filled sections, in order', async () => {
		await addCaseStudy('cs', await addProject('a', { title: 'Project A' }), {
			sections: {
				results: { markdown: 'R', html: '<p>R</p>' },
				problem: { markdown: '', html: '' },
				context: { markdown: 'C', html: '<p>C</p>' },
			},
		});
		expect(await content.getCaseStudy('cs')).toStrictEqual({
			slug: 'cs',
			projectSlug: 'a',
			projectTitle: 'Project A',
			title: 'cs',
			summary: 'cs summary',
			cover: undefined,
			sections: [
				{ key: 'context', title: 'Context and background', html: '<p>C</p>' },
				{ key: 'results', title: 'Results', html: '<p>R</p>' },
			],
			publishedAt: past,
			seo: { title: 'cs', description: 'cs summary' },
		});
	});

	test('use the project image when there is no cover', async () => {
		const image = await addMedia('/project.webp');
		const cover = await addMedia('/cover.webp');
		await addCaseStudy('without', await addProject('a', { thumbnailId: image }));
		await addCaseStudy('with', await addProject('b', { thumbnailId: image }), { coverId: cover });
		expect((await content.getCaseStudy('without'))?.cover).toBe('/project.webp');
		expect((await content.getCaseStudy('with'))?.cover).toBe('/cover.webp');
	});
});

describe('posts', () => {
	test('are newest first, with their own tags', async () => {
		await addPost('old', { publishedAt: '2026-01-01T00:00:00.000Z' });
		const id = await addPost('new');
		const tags = await testDb.db.insert(schema.tags).values([{ name: 'Zod', slug: 'zod' }, { name: 'Astro', slug: 'astro' }]).returning();
		await testDb.db.insert(schema.postTags).values(tags.map((tag) => ({ postId: id, tagId: tag.id })));

		expect((await content.getPosts()).map((post) => [post.slug, post.tags])).toEqual([
			['new', ['Astro', 'Zod']],
			['old', []],
		]);
		expect((await content.getPost('new'))?.tags).toEqual(['Astro', 'Zod']);
		expect((await content.getPost('old'))?.tags).toEqual([]);
	});

	test('SEO falls back to the title and excerpt', async () => {
		await addPost('a');
		expect((await content.getPost('a'))?.seo).toEqual({ title: 'a', description: 'a excerpt' });
	});
});

test('experience follows its sort order', async () => {
	const job = { position: 'Dev', location: 'Jakarta', startMonth: '2026-01', description: 'x', descriptionHtml: '<p>x</p>', tech: ['Go'] };
	await testDb.db.insert(schema.experiences).values([
		{ ...job, company: 'B', sortOrder: 2 },
		{ ...job, company: 'A', sortOrder: 1, endMonth: '2026-02' },
	]);
	expect(await content.getExperience()).toStrictEqual([
		{ company: 'A', role: 'Dev', location: 'Jakarta', startMonth: '2026-01', endMonth: '2026-02', descriptionHtml: '<p>x</p>', tags: ['Go'] },
		{ company: 'B', role: 'Dev', location: 'Jakarta', startMonth: '2026-01', endMonth: undefined, descriptionHtml: '<p>x</p>', tags: ['Go'] },
	]);
});

test('skill groups follow their first skill', async () => {
	await testDb.db.insert(schema.skills).values([
		{ name: 'Git', category: 'Tools', sortOrder: 2 },
		{ name: 'Go', category: 'Languages', sortOrder: 1 },
		{ name: 'TypeScript', category: 'Languages', sortOrder: 3 },
	]);
	expect(await content.getSkillGroups()).toEqual([
		{ category: 'Languages', skills: ['Go', 'TypeScript'] },
		{ category: 'Tools', skills: ['Git'] },
	]);
});

test('profile', async () => {
	await testDb.db.insert(schema.profile).values({
		id: 1, name: 'N', role: 'R', biography: 'b', biographyHtml: '<p>b</p>', email: 'e@x.test', location: 'L',
		imageId: await addMedia('/me.webp'), socialLinks: [{ label: 'GitHub', href: 'https://g.test' }],
	});
	expect(await content.getProfile()).toStrictEqual({
		name: 'N', role: 'R', biographyHtml: '<p>b</p>', image: '/me.webp', email: 'e@x.test', location: 'L',
		resumeUrl: undefined, socialLinks: [{ label: 'GitHub', href: 'https://g.test' }],
	});
});

test('empty tables', async () => {
	expect(await content.getProjects()).toEqual([]);
	expect(await content.getCaseStudies()).toEqual([]);
	expect(await content.getExperience()).toEqual([]);
	expect(await content.getSkillGroups()).toEqual([]);
	expect(await content.getPosts()).toEqual([]);
	await expect(content.getProfile()).rejects.toThrow('No profile');
});

describe('database rules', () => {
	test('used media cannot be deleted', async () => {
		const id = await addMedia('/a.webp');
		await addProject('a', { thumbnailId: id });
		await expect(testDb.db.delete(schema.media).where(eq(schema.media.id, id)).run()).rejects.toThrow();
	});

	test('deleting a project deletes its case study', async () => {
		const id = await addProject('a');
		await addCaseStudy('cs', id);
		await testDb.db.delete(schema.projects).where(eq(schema.projects.id, id));
		expect(await testDb.db.select().from(schema.caseStudies)).toEqual([]);
	});

	test('unknown statuses are rejected', async () => {
		await expect(addProject('a', { status: 'live' as 'draft' })).rejects.toThrow();
	});
});
