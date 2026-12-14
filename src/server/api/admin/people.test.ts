import { expect, test } from 'vitest';
import { useAdmin } from './test-helpers';

const admin = useAdmin();

const job = (over: Record<string, unknown> = {}) => ({
	company: 'Acme',
	position: 'Developer',
	employmentType: 'Full-time',
	location: 'Jakarta',
	startMonth: '2024-01',
	endMonth: null,
	description: 'Built **things**',
	tech: ['Go'],
	...over,
});

test('experience renders Markdown on save and shows on the public API', async () => {
	const res = await admin.post('/api/admin/experience', job());
	expect(res.status).toBe(201);
	expect(res.body.data.descriptionHtml).toBe('<p>Built <strong>things</strong></p>\n');
	expect((await admin.get('/api/public/experience')).body.data).toHaveLength(1);
});

test('experience months are checked', async () => {
	const res = await admin.post('/api/admin/experience', job({ startMonth: '2024-13', endMonth: '2023-01' }));
	expect(res.status).toBe(422);
	expect(Object.keys(res.body.error.fields)).toContain('startMonth');
	const order = await admin.post('/api/admin/experience', job({ startMonth: '2024-05', endMonth: '2024-01' }));
	expect(order.body.error.fields).toEqual({ endMonth: 'Must not be before the start' });
});

test('raw HTML in Markdown is escaped', async () => {
	const res = await admin.post('/api/admin/experience', job({ description: '<script>x</script>' }));
	expect(res.body.data.descriptionHtml).not.toContain('<script>');
});

test('skills CRUD and order', async () => {
	const a = (await admin.post('/api/admin/skills', { name: 'Go', category: 'Backend', label: null })).body.data.id;
	const b = (await admin.post('/api/admin/skills', { name: 'SQL', category: 'Backend' })).body.data.id;
	await admin.put('/api/admin/skills/order', { ids: [b, a] });
	expect((await admin.get('/api/public/skills')).body.data).toEqual([{ category: 'Backend', skills: ['SQL', 'Go'] }]);
	expect((await admin.post('/api/admin/skills', { name: '', category: 'x' })).status).toBe(422);
});

const me = (over: Record<string, unknown> = {}) => ({
	name: 'Tomy',
	role: 'Developer',
	biography: 'Hello\n\nWorld',
	imageId: null,
	email: 'hi@example.com',
	location: 'Jakarta',
	resumeUrl: '/resume.pdf',
	socialLinks: [{ label: 'GitHub', href: 'https://github.com/x' }],
	...over,
});

test('profile is 404 before it exists, then saved as the single row', async () => {
	expect((await admin.get('/api/admin/profile')).status).toBe(404);
	expect((await admin.put('/api/admin/profile', me())).status).toBe(200);
	const res = await admin.put('/api/admin/profile', me({ name: 'Rahmat' }));
	expect(res.body.data).toMatchObject({ id: 1, name: 'Rahmat', biographyHtml: '<p>Hello</p>\n<p>World</p>\n' });
	expect((await admin.get('/api/public/profile')).body.data.name).toBe('Rahmat');
});

test('profile links and email are checked', async () => {
	const res = await admin.put('/api/admin/profile', me({ email: 'nope', socialLinks: [{ label: 'X', href: 'http://x' }] }));
	expect(res.status).toBe(422);
	expect(Object.keys(res.body.error.fields).sort()).toEqual(['email', 'socialLinks.0.href']);
});
