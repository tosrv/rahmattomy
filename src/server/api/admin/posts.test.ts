import { expect, test } from 'vitest';
import { useAdmin } from './test-helpers';

const admin = useAdmin();

const post = (over: Record<string, unknown> = {}) => ({
	title: 'Hello',
	slug: 'hello',
	excerpt: 'Short',
	markdown: '# Hi',
	coverId: null,
	categoryId: null,
	tagIds: [],
	featured: false,
	status: 'published',
	publishedAt: null,
	...over,
});

const tag = async (slug: string) => (await admin.post('/api/admin/tags', { name: slug.toUpperCase(), slug })).body.data.id;

test('post saves html and tags, and replaces tags on update', async () => {
	const [a, b] = [await tag('a'), await tag('b')];
	const created = await admin.post('/api/admin/posts', post({ tagIds: [a, b] }));
	expect(created.status).toBe(201);
	expect(created.body.data).toMatchObject({ html: '<h1>Hi</h1>\n', tagIds: [a, b] });

	const id = created.body.data.id;
	expect((await admin.put(`/api/admin/posts/${id}`, post({ tagIds: [b] }))).body.data.tagIds).toEqual([b]);
	expect((await admin.get(`/api/admin/posts/${id}`)).body.data.tagIds).toEqual([b]);
	expect((await admin.get('/api/public/posts/hello')).body.data.tags).toEqual(['B']);
});

test('unknown tag is 422 and nothing is saved', async () => {
	const res = await admin.post('/api/admin/posts', post({ tagIds: [999] }));
	expect(res.status).toBe(422);
	expect(res.body.error.fields).toEqual({ tagIds: 'Unknown tag' });
	expect((await admin.get('/api/admin/posts')).body.data).toHaveLength(0);
});

test('post list leaves out the body', async () => {
	await admin.post('/api/admin/posts', post());
	const [row] = (await admin.get('/api/admin/posts')).body.data;
	expect(row).not.toHaveProperty('markdown');
	expect(row).not.toHaveProperty('html');
});

test('a future date is scheduled, not public', async () => {
	await admin.post('/api/admin/posts', post({ publishedAt: '2999-01-01T00:00:00.000Z' }));
	expect((await admin.get('/api/public/posts')).body.data).toHaveLength(0);
	expect((await admin.get('/api/admin/stats')).body.data.posts).toEqual({ draft: 0, published: 0, scheduled: 1 });
});

test('category in use cannot be deleted', async () => {
	const cat = await admin.post('/api/admin/categories', { name: 'Notes', slug: 'notes', kind: 'post' });
	expect(cat.status).toBe(201);
	await admin.post('/api/admin/posts', post({ categoryId: cat.body.data.id }));
	const res = await admin.del(`/api/admin/categories/${cat.body.data.id}`);
	expect(res.status).toBe(409);
	expect(res.body.error.code).toBe('in_use');
});

test('same category slug may exist once per kind', async () => {
	expect((await admin.post('/api/admin/categories', { name: 'Web', slug: 'web', kind: 'post' })).status).toBe(201);
	expect((await admin.post('/api/admin/categories', { name: 'Web', slug: 'web', kind: 'project' })).status).toBe(201);
	expect((await admin.post('/api/admin/categories', { name: 'Web', slug: 'web', kind: 'post' })).status).toBe(409);
});

test('deleting a tag removes it from posts', async () => {
	const a = await tag('a');
	const id = (await admin.post('/api/admin/posts', post({ tagIds: [a] }))).body.data.id;
	expect((await admin.del(`/api/admin/tags/${a}`)).status).toBe(204);
	expect((await admin.get(`/api/admin/posts/${id}`)).body.data.tagIds).toEqual([]);
});

test('stats count content and list recent edits', async () => {
	await admin.post('/api/admin/posts', post({ status: 'draft' }));
	const { data } = (await admin.get('/api/admin/stats')).body;
	expect(data.posts).toEqual({ draft: 1, published: 0, scheduled: 0 });
	expect(data.projects).toEqual({ draft: 0, published: 0, scheduled: 0 });
	expect(data.recent[0]).toMatchObject({ type: 'post', title: 'Hello' });
});

test('preview renders Markdown without raw HTML', async () => {
	const res = await admin.post('/api/admin/preview', { markdown: '**b** <img src=x onerror=alert(1)>' });
	expect(res.body.data.html).toContain('<strong>b</strong>');
	expect(res.body.data.html).not.toContain('<img');
});

test('media lists existing files', async () => {
	await admin.addMedia('x.webp');
	expect((await admin.get('/api/admin/media')).body.data).toMatchObject([{ path: 'x.webp' }]);
});

test('updating a missing post with tags is 404', async () => {
	const a = await tag('a');
	expect((await admin.put('/api/admin/posts/999', post({ tagIds: [a] }))).status).toBe(404);
});
