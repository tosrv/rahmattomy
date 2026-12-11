import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import * as schema from '../db/schema';
import { createTestDb } from '../db/test-db';
import { createApp } from '../app';

let testDb: Awaited<ReturnType<typeof createTestDb>>;

const ctx = { waitUntil() {}, passThroughOnException() {}, props: {} } as unknown as ExecutionContext;
const get = (path: string, d1: unknown = testDb.d1) =>
	createApp(async () => new Response('astro')).fetch(
		new Request(`https://example.com/api/public${path}`),
		{ SITE_ENV: 'staging', DB: d1 } as unknown as Env,
		ctx,
	);

beforeAll(async () => {
	testDb = await createTestDb();
});
afterAll(() => testDb.dispose());

const lists = ['/projects', '/case-studies', '/experience', '/skills', '/posts'];

test.each(lists)('%s is an empty list at first', async (path) => {
	const res = await get(path);
	expect(res.status).toBe(200);
	expect(await res.json()).toEqual({ data: [] });
});

test('returns public content only', async () => {
	const publishing = { status: 'published' as const, publishedAt: '2026-01-01T00:00:00.000Z' };
	const { db } = testDb;
	await db.insert(schema.profile).values({
		id: 1, name: 'N', role: 'R', biography: '', biographyHtml: '', email: 'e@x.test', location: 'L', socialLinks: [],
	});
	const project = { description: 'd', tech: [] };
	const [live] = await db.insert(schema.projects).values({ ...project, title: 'Live', slug: 'live', ...publishing }).returning();
	await db.insert(schema.projects).values([
		{ ...project, title: 'Draft', slug: 'draft' },
		{ ...project, title: 'Later', slug: 'later', status: 'published', publishedAt: '2999-01-01T00:00:00.000Z' },
	]);
	await db.insert(schema.caseStudies).values({ projectId: live.id, title: 'CS', slug: 'cs', summary: '', sections: {}, ...publishing });
	await db.insert(schema.posts).values({ title: 'P', slug: 'p', excerpt: '', markdown: 'private source', html: '', ...publishing });

	expect(await (await get('/profile')).json()).toMatchObject({ data: { name: 'N' } });
	expect(await (await get('/projects')).json()).toMatchObject({ data: [{ slug: 'live' }] });
	for (const path of ['/projects/live', '/case-studies/cs', '/posts/p']) {
		const res = await get(path);
		expect(res.status).toBe(200);
		expect(await res.json()).toMatchObject({ data: { slug: path.split('/').at(-1) } });
	}
	expect(await (await get('/posts')).text()).not.toContain('private source');
});

test.each(['/projects/draft', '/projects/later', '/projects/nope', '/projects/%27', '/projects/%25', '/case-studies/nope', '/posts/nope'])(
	'%s returns JSON 404',
	async (path) => {
		const res = await get(path);
		expect(res.status).toBe(404);
		expect(await res.json()).toEqual({ error: { code: 'not_found', message: 'Not found' } });
	},
);

test.each(['/profile', ...lists, '/projects/a'])('%s hides database errors', async (path) => {
	vi.spyOn(console, 'error').mockImplementation(() => {});
	const broken = {
		prepare() {
			throw new Error('secret detail');
		},
	};
	const res = await get(path, broken);
	expect(res.status).toBe(500);
	expect(await res.json()).toEqual({ error: { code: 'internal_error', message: 'Something went wrong' } });
});
