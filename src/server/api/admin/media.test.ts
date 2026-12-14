import { expect, test } from 'vitest';
import * as schema from '../../db/schema';
import { fixtures } from '../../media/fixtures';
import { useAdmin } from './test-helpers';

const admin = useAdmin();

const form = (bytes: Uint8Array<ArrayBuffer>, name = 'photo.png', alt?: string) => {
	const data = new FormData();
	data.set('file', new File([bytes], name));
	if (alt !== undefined) data.set('alt', alt);
	return data;
};

test('upload stores the file in R2 and records it', async () => {
	const res = await admin.upload(form(fixtures.png(640, 480), '../../evil name.png', 'A chart'));
	expect(res.status).toBe(201);
	const row = res.body.data;
	expect(row).toMatchObject({ mimeType: 'image/png', width: 640, height: 480, alt: 'A chart', filename: 'evil name.png' });
	expect(row.path).toMatch(/^\/media\/[a-f0-9]{32}\.png$/);

	const served = await admin.get(row.path);
	expect(served.status).toBe(200);
	expect(served.res.headers.get('content-type')).toBe('image/png');
});

test('type comes from the bytes, not the name', async () => {
	const res = await admin.upload(form(fixtures.gif(10, 10), 'looks-like.png'));
	expect(res.body.data).toMatchObject({ mimeType: 'image/gif' });
	expect(res.body.data.path).toMatch(/\.gif$/);
});

test('SVG and other files are rejected', async () => {
	const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
	const res = await admin.upload(form(svg, 'x.svg'));
	expect(res.status).toBe(422);
	expect(res.body.error.fields).toEqual({ file: 'Use a JPEG, PNG, WebP or GIF image' });
	expect((await admin.media.list()).objects).toHaveLength(0);
});

test('missing file is 422', async () => {
	expect((await admin.upload(new FormData())).status).toBe(422);
});

test('files over 5 MB are rejected', async () => {
	const big = new Uint8Array(5 * 1024 * 1024 + 1);
	big.set(fixtures.png(10, 10));
	const res = await admin.upload(form(big));
	expect(res.status).toBe(413);
});

test('alt text can be edited', async () => {
	const { id } = (await admin.upload(form(fixtures.png(1, 1)))).body.data;
	const res = await admin.put(`/api/admin/media/${id}`, { alt: 'New alt' });
	expect(res.body.data.alt).toBe('New alt');
});

test('delete removes the row and the R2 object', async () => {
	const { id, path } = (await admin.upload(form(fixtures.png(1, 1)))).body.data;
	expect((await admin.del(`/api/admin/media/${id}`)).status).toBe(204);
	expect((await admin.get(path)).status).toBe(404);
	expect((await admin.media.list()).objects).toHaveLength(0);
});

test('delete is refused while a record uses the image', async () => {
	const { id } = (await admin.upload(form(fixtures.png(1, 1)))).body.data;
	await admin.db.insert(schema.projects).values({ title: 'P', slug: 'p', description: 'd', tech: [], thumbnailId: id });
	const res = await admin.del(`/api/admin/media/${id}`);
	expect(res.status).toBe(409);
	expect(res.body.error.code).toBe('in_use');
	expect((await admin.media.list()).objects).toHaveLength(1);
});

test.each(['post', 'experience', 'case study', 'profile'])('delete is refused while %s Markdown uses the image', async (where) => {
	const { id, path } = (await admin.upload(form(fixtures.png(1, 1)))).body.data;
	const md = `![x](${path})`;
	const { db } = admin;
	if (where === 'post') await db.insert(schema.posts).values({ title: 'T', slug: 't', excerpt: '', markdown: md, html: '' });
	if (where === 'experience')
		await db.insert(schema.experiences).values({ company: 'C', position: 'P', location: 'L', startMonth: '2024-01', description: md, descriptionHtml: '', tech: [] });
	if (where === 'case study') {
		const [p] = await db.insert(schema.projects).values({ title: 'P', slug: 'p', description: 'd', tech: [] }).returning();
		await db.insert(schema.caseStudies).values({ projectId: p.id, title: 'C', slug: 'c', summary: 's', sections: { results: { markdown: md, html: '' } } });
	}
	if (where === 'profile')
		await db.insert(schema.profile).values({ id: 1, name: 'N', role: 'R', biography: md, biographyHtml: '', email: 'a@b.co', location: 'L', socialLinks: [] });
	const res = await admin.del(`/api/admin/media/${id}`);
	expect(res.status).toBe(409);
});

test('seeded files outside R2 can be removed from the library', async () => {
	const id = await admin.addMedia('/projects/old.webp');
	expect((await admin.del(`/api/admin/media/${id}`)).status).toBe(204);
});

test('uploads without Content-Length stop being read past the limit', async () => {
	const { createApp } = await import('../../app');
	const chunk = new Uint8Array(1024 * 1024);
	let pulled = 0;
	const stream = new ReadableStream<Uint8Array>({
		pull(controller) {
			if (pulled >= 40 * chunk.length) return controller.close();
			pulled += chunk.length;
			controller.enqueue(chunk);
		},
	});
	const req = new Request('https://example.com/api/admin/media', {
		method: 'POST',
		headers: { Origin: 'https://example.com', 'Content-Type': 'multipart/form-data; boundary=x' },
		body: stream,
		duplex: 'half',
	} as RequestInit);
	expect(req.headers.get('content-length')).toBeNull();
	const env = { SITE_ENV: 'staging', DB: admin.db.$client, MEDIA: admin.media } as unknown as Env;
	const res = await createApp(async () => new Response(''), { devBypass: true }).fetch(req, env, {
		waitUntil() {},
		passThroughOnException() {},
		props: {},
	} as unknown as ExecutionContext);
	expect(res.status).toBe(413);
	expect(pulled).toBeLessThan(8 * chunk.length);
});
