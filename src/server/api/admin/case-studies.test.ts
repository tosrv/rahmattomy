import { expect, test } from 'vitest';
import { useAdmin } from './test-helpers';

const admin = useAdmin();

const newProject = async (status = 'published', slug = 'shop') =>
	(await admin.post('/api/admin/projects', { title: 'Shop', slug, description: 'd', status })).body.data.id;

const study = (projectId: number, over: Record<string, unknown> = {}) => ({
	projectId,
	title: 'How the shop works',
	slug: 'shop-story',
	summary: 'Summary',
	coverId: null,
	sections: { context: 'Some **context**', results: '' },
	status: 'published',
	publishedAt: null,
	...over,
});

test('sections are rendered on save and edited as Markdown', async () => {
	const res = await admin.post('/api/admin/case-studies', study(await newProject()));
	expect(res.status).toBe(201);
	expect(res.body.data.sections).toEqual({ context: 'Some **context**' });

	const pub = await admin.get('/api/public/case-studies/shop-story');
	expect(pub.body.data.sections).toEqual([{ key: 'context', title: 'Context and background', html: '<p>Some <strong>context</strong></p>\n' }]);
});

test('unknown section keys are rejected', async () => {
	const res = await admin.post('/api/admin/case-studies', study(await newProject(), { sections: { intro: 'x' } }));
	expect(res.status).toBe(422);
});

test('one case study per project', async () => {
	const projectId = await newProject();
	await admin.post('/api/admin/case-studies', study(projectId));
	const res = await admin.post('/api/admin/case-studies', study(projectId, { slug: 'other' }));
	expect(res.status).toBe(409);
	expect(res.body.error.fields).toEqual({ projectId: 'This project already has a case study' });
});

test('unknown project is 422', async () => {
	expect((await admin.post('/api/admin/case-studies', study(999))).status).toBe(422);
});

test('a published case study of a draft project stays hidden', async () => {
	await admin.post('/api/admin/case-studies', study(await newProject('draft')));
	expect((await admin.get('/api/public/case-studies')).body.data).toHaveLength(0);
	expect((await admin.get('/api/public/case-studies/shop-story')).status).toBe(404);
});

test('list, update and delete', async () => {
	const { id } = (await admin.post('/api/admin/case-studies', study(await newProject()))).body.data;
	expect((await admin.get('/api/admin/case-studies')).body.data).toHaveLength(1);
	const res = await admin.put(`/api/admin/case-studies/${id}`, study(1, { projectId: (await admin.get(`/api/admin/case-studies/${id}`)).body.data.projectId, title: 'New' }));
	expect(res.body.data.title).toBe('New');
	expect((await admin.del(`/api/admin/case-studies/${id}`)).status).toBe(204);
});
