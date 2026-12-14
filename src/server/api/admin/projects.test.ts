import { sql } from 'drizzle-orm';
import { expect, test, vi } from 'vitest';
import { useAdmin } from './test-helpers';

const admin = useAdmin();

const project = (over: Record<string, unknown> = {}) => ({
	title: 'Shop',
	slug: 'shop',
	subtitle: null,
	description: 'A shop',
	year: 2025,
	thumbnailId: null,
	previewId: null,
	categoryId: null,
	tech: ['Astro'],
	liveUrl: 'https://shop.example',
	repoUrl: '',
	featured: false,
	status: 'draft',
	publishedAt: null,
	...over,
});

test('creates, reads, lists and deletes a project', async () => {
	const created = await admin.post('/api/admin/projects', project());
	expect(created.status).toBe(201);
	const { id } = created.body.data;
	expect(created.body.data).toMatchObject({ slug: 'shop', repoUrl: null, status: 'draft', publishedAt: null });

	expect((await admin.get(`/api/admin/projects/${id}`)).body.data.title).toBe('Shop');
	expect((await admin.get('/api/admin/projects')).body.data).toHaveLength(1);
	expect((await admin.del(`/api/admin/projects/${id}`)).status).toBe(204);
	expect((await admin.get(`/api/admin/projects/${id}`)).status).toBe(404);
});

test('invalid input lists each field', async () => {
	const res = await admin.post('/api/admin/projects', project({ title: ' ', slug: 'Bad Slug', liveUrl: 'javascript:alert(1)', year: 3000 }));
	expect(res.status).toBe(422);
	expect(res.body.error.code).toBe('invalid');
	expect(Object.keys(res.body.error.fields).sort()).toEqual(['liveUrl', 'slug', 'title', 'year']);
});

test('non-JSON body is 400', async () => {
	const res = await admin.post('/api/admin/projects', undefined);
	expect(res.status).toBe(400);
});

test('duplicate slug is 409 on the slug field', async () => {
	await admin.post('/api/admin/projects', project());
	const res = await admin.post('/api/admin/projects', project({ title: 'Other' }));
	expect(res.status).toBe(409);
	expect(res.body.error.fields).toEqual({ slug: 'Already used' });
});

test('unknown media is 422', async () => {
	const res = await admin.post('/api/admin/projects', project({ thumbnailId: 999 }));
	expect(res.status).toBe(422);
});

test('publishing without a date uses now, and the public API sees it at once', async () => {
	const { id } = (await admin.post('/api/admin/projects', project())).body.data;
	expect((await admin.get('/api/public/projects')).body.data).toHaveLength(0);

	const res = await admin.put(`/api/admin/projects/${id}`, project({ status: 'published' }));
	expect(res.status).toBe(200);
	expect(Date.parse(res.body.data.publishedAt)).toBeLessThanOrEqual(Date.now());
	expect((await admin.get('/api/public/projects')).body.data.map((p: { slug: string }) => p.slug)).toEqual(['shop']);

	const back = await admin.put(`/api/admin/projects/${id}`, project({ status: 'draft', publishedAt: res.body.data.publishedAt }));
	expect(back.body.data.publishedAt).toBe(res.body.data.publishedAt);
	expect((await admin.get('/api/public/projects')).body.data).toHaveLength(0);
});

test('update changes updatedAt', async () => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date('2030-01-01T00:00:00.000Z') });
	try {
		const { id } = (await admin.post('/api/admin/projects', project())).body.data;
		const res = await admin.put(`/api/admin/projects/${id}`, project({ title: 'Renamed' }));
		expect(res.body.data.updatedAt).toBe('2030-01-01T00:00:00.000Z');
	} finally {
		vi.useRealTimers();
	}
});

test('reorder sets sort order from the id list', async () => {
	const a = (await admin.post('/api/admin/projects', project({ slug: 'a' }))).body.data.id;
	const b = (await admin.post('/api/admin/projects', project({ slug: 'b' }))).body.data.id;
	expect((await admin.put('/api/admin/projects/order', { ids: [b, a] })).status).toBe(204);
	expect((await admin.get('/api/admin/projects')).body.data.map((p: { id: number }) => p.id)).toEqual([b, a]);
});

test('media in use cannot be deleted from under a project', async () => {
	const mediaId = await admin.addMedia();
	await admin.post('/api/admin/projects', project({ thumbnailId: mediaId }));
	await expect(admin.db.run(sql`DELETE FROM media`)).rejects.toMatchObject({ cause: { message: expect.stringMatching(/FOREIGN KEY/) } });
});

test.each(['/api/admin/projects/abc', '/api/admin/projects/0', '/api/admin/projects/99'])('%s is 404', async (path) => {
	expect((await admin.get(path)).status).toBe(404);
});

test('saving without SEO fields keeps the stored SEO', async () => {
	const { id } = (await admin.post('/api/admin/projects', project({ seoTitle: 'SEO T', seoDescription: 'SEO D' }))).body.data;
	const res = await admin.put(`/api/admin/projects/${id}`, project({ title: 'Renamed' }));
	expect(res.body.data).toMatchObject({ title: 'Renamed', seoTitle: 'SEO T', seoDescription: 'SEO D' });
});

test('gallery images are saved in order, replaced on update, and shown publicly', async () => {
	const [a, b] = [await admin.addMedia('/media/aaaaaaaa.webp'), await admin.addMedia('/media/bbbbbbbb.webp')];
	const created = await admin.post('/api/admin/projects', project({ galleryIds: [b, a], status: 'published' }));
	expect(created.body.data.galleryIds).toEqual([b, a]);
	const { id } = created.body.data;
	expect((await admin.get(`/api/admin/projects/${id}`)).body.data.galleryIds).toEqual([b, a]);

	const pub = await admin.get('/api/public/projects/shop');
	expect(pub.body.data.gallery.map((g: { src: string }) => g.src)).toEqual(['/media/bbbbbbbb.webp', '/media/aaaaaaaa.webp']);

	expect((await admin.put(`/api/admin/projects/${id}`, project({ galleryIds: [a], status: 'published' }))).body.data.galleryIds).toEqual([a]);
	// Leaving galleryIds out keeps the gallery.
	expect((await admin.put(`/api/admin/projects/${id}`, project({ status: 'published' }))).body.data.galleryIds).toEqual([a]);
});

test('unknown gallery media is 422', async () => {
	const res = await admin.post('/api/admin/projects', project({ galleryIds: [999] }));
	expect(res.status).toBe(422);
	expect(res.body.error.fields).toEqual({ galleryIds: 'Unknown image' });
});
