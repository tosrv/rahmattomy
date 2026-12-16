// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from './App';

type Handler = (method: string, path: string, body: unknown) => { status: number; body?: unknown };
let handler: Handler;
const calls: { method: string; path: string; body: unknown }[] = [];

beforeEach(() => {
	calls.length = 0;
	vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
		const method = init.method ?? 'GET';
		const path = url.replace('/api/admin', '');
		const body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
		calls.push({ method, path, body });
		if (path === '/me') return Response.json({ data: { email: 'me@example.com' } });
		const res = handler(method, path, body);
		return res.status === 204 ? new Response(null, { status: 204 }) : Response.json(res.body, { status: res.status });
	});
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

const at = (path: string) =>
	render(
		<MemoryRouter initialEntries={[path]}>
			<App />
		</MemoryRouter>,
	);

const zero = { draft: 0, published: 0, scheduled: 0 };

test('dashboard shows counts and the signed-in email', async () => {
	handler = () => ({
		status: 200,
		body: { data: { projects: { draft: 1, published: 2, scheduled: 0 }, caseStudies: zero, posts: zero, experience: 3, skills: 4, recent: [{ type: 'project', id: 7, title: 'Shop', updatedAt: '2026-12-14T00:00:00Z' }] } },
	});
	at('/');
	const projects = (await within(screen.getByRole('main')).findByRole('link', { name: 'Projects' })).closest('[data-slot=card]') as HTMLElement;
	expect(projects.textContent).toContain('2');
	expect(projects.textContent).toContain('0 scheduled and 1 drafts');
	expect(screen.getByRole('link', { name: 'Shop' }).getAttribute('href')).toBe('/projects/7');
	expect(await screen.findByText('me@example.com')).toBeTruthy();
});

test('new project fills the slug from the title until the slug is edited', async () => {
	handler = () => ({ status: 200, body: { data: [] } });
	at('/projects/new');
	const title = await screen.findByLabelText(/^Title/);
	const slug = screen.getByLabelText(/^Slug/) as HTMLInputElement;
	fireEvent.change(title, { target: { value: 'My Shop!' } });
	expect(slug.value).toBe('my-shop');
	fireEvent.change(slug, { target: { value: 'custom' } });
	fireEvent.change(title, { target: { value: 'Other' } });
	expect(slug.value).toBe('custom');
});

test('server field errors show under their fields', async () => {
	handler = (method) =>
		method === 'POST'
			? { status: 409, body: { error: { code: 'conflict', message: 'This slug is already used', fields: { slug: 'Already used' } } } }
			: { status: 200, body: { data: [] } };
	at('/projects/new');
	fireEvent.change(await screen.findByLabelText(/^Title/), { target: { value: 'Shop' } });
	fireEvent.click(screen.getByRole('button', { name: 'Create' }));
	expect(await screen.findByText('Already used')).toBeTruthy();
	expect(screen.getByLabelText(/^Slug/).getAttribute('aria-invalid')).toBe('true');
	const sent = calls.find((c) => c.method === 'POST')!.body as Record<string, unknown>;
	expect(sent).toMatchObject({ title: 'Shop', slug: 'shop', tech: [], year: null, status: 'draft', publishedAt: null, thumbnailId: null });
});

test('editing loads the item and saves it', async () => {
	const row = { id: 5, position: 'Dev', company: 'Acme', employmentType: null, location: 'Jakarta', startMonth: '2024-01', endMonth: null, description: 'x', tech: ['Go', 'SQL'] };
	handler = (method, path, body) => ({ status: 200, body: { data: method === 'PUT' ? { ...row, ...(body as object) } : path === '/experience' ? [row] : row } });
	at('/experience/5');
	const tech = (await screen.findByLabelText(/^Tech/)) as HTMLInputElement;
	expect(tech.value).toBe('Go, SQL');
	fireEvent.change(tech, { target: { value: 'Go, Rust' } });
	fireEvent.click(screen.getByRole('button', { name: 'Save' }));
	expect(await screen.findByText('Saved.')).toBeTruthy();
	expect(calls.find((c) => c.method === 'PUT')).toMatchObject({ path: '/experience/5', body: { tech: ['Go', 'Rust'], endMonth: '' } });
});

test('list shows status and reorders', async () => {
	handler = (method) =>
		method === 'PUT'
			? { status: 204 }
			: { status: 200, body: { data: [{ id: 1, title: 'A', status: 'draft', publishedAt: null }, { id: 2, title: 'B', status: 'published', publishedAt: '2999-01-01T00:00:00Z' }] } };
	at('/projects');
	expect(await screen.findByText('scheduled')).toBeTruthy();
	fireEvent.click(screen.getByRole('button', { name: 'Move B up' }));
	await waitFor(() => expect(calls.at(-1)).toMatchObject({ method: 'PUT', path: '/projects/order', body: { ids: [2, 1] } }));
});

test('profile starts empty when none exists', async () => {
	handler = (_m, path) => (path === '/profile' ? { status: 404, body: { error: { code: 'not_found', message: 'Not found' } } } : { status: 200, body: { data: [] } });
	at('/profile');
	expect(((await screen.findByLabelText(/^Name/)) as HTMLInputElement).value).toBe('');
	expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
});

const img = (id: number, over = {}) => ({ id, path: `/media/img${id}aaaaaa.webp`, filename: `f${id}.webp`, alt: `alt ${id}`, width: 10, height: 10, size: 2048, mimeType: 'image/webp', ...over });

test('media library shows the in-use message when delete is refused', async () => {
	handler = (method) =>
		method === 'DELETE'
			? { status: 409, body: { error: { code: 'in_use', message: 'Still used by other content' } } }
			: { status: 200, body: { data: [img(1)] } };
	at('/media');
	fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
	fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
	expect(await screen.findByText('Still used by other content')).toBeTruthy();
	expect(screen.getByAltText('alt 1')).toBeTruthy();
});

test('media library uploads a file and lists it first', async () => {
	handler = (method) => (method === 'POST' ? { status: 201, body: { data: img(2) } } : { status: 200, body: { data: [img(1)] } });
	at('/media');
	await screen.findByAltText('alt 1');
	const input = screen.getByLabelText('Upload images') as HTMLInputElement;
	fireEvent.change(input, { target: { files: [new File([new Uint8Array([1])], 'new.gif', { type: 'image/gif' })] } });
	await waitFor(() => expect(screen.getAllByRole('img').map((i) => i.getAttribute('alt'))).toEqual(['alt 2', 'alt 1']));
	expect(calls.find((c) => c.method === 'POST')!.path).toBe('/media');
});

test('gallery adds images from the picker and sends their ids', async () => {
	handler = (method, path) => {
		if (path === '/media') return { status: 200, body: { data: [img(1), img(2)] } };
		if (method === 'PUT') return { status: 200, body: { data: { id: 3, title: 'P', slug: 'p', tech: [], galleryIds: [2] } } };
		if (path === '/projects/3') return { status: 200, body: { data: { id: 3, title: 'P', slug: 'p', tech: [], galleryIds: [] } } };
		return { status: 200, body: { data: [] } };
	};
	at('/projects/3');
	fireEvent.click(await screen.findByRole('button', { name: 'Add image' }));
	fireEvent.click(await within(await screen.findByRole('dialog')).findByRole('button', { name: 'alt 2' }));
	fireEvent.click(screen.getByRole('button', { name: 'Save' }));
	await waitFor(() => expect(calls.at(-1)).toMatchObject({ method: 'PUT', body: { galleryIds: [2] } }));
});

test('case study editor sends sections and SEO', async () => {
	handler = (method, path) => {
		if (path === '/projects') return { status: 200, body: { data: [{ id: 4, title: 'Shop' }] } };
		if (method === 'POST') return { status: 201, body: { data: { id: 9 } } };
		return { status: 200, body: { data: [] } };
	};
	at('/case-studies/new');
	const project = await screen.findByLabelText(/^Project/);
	await screen.findByRole('option', { name: 'Shop' });
	fireEvent.change(project, { target: { value: '4' } });
	fireEvent.change(screen.getByLabelText(/^Title/), { target: { value: 'Shop story' } });
	expect(screen.queryByRole('textbox', { name: 'Results' })).toBeNull();
	const toggle = screen.getByRole('button', { name: /^Results/ });
	fireEvent.click(toggle);
	fireEvent.change(screen.getByRole('textbox', { name: 'Results' }), { target: { value: 'It *works*' } });
	// Closing a section hides it but keeps its text.
	fireEvent.click(toggle);
	expect(screen.queryByRole('textbox', { name: 'Results' })).toBeNull();
	fireEvent.change(screen.getByLabelText(/SEO title/), { target: { value: 'Short' } });
	fireEvent.click(screen.getByRole('button', { name: 'Create' }));
	await waitFor(() =>
		expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({
			projectId: 4,
			slug: 'shop-story',
			sections: { results: 'It *works*' },
			seoTitle: 'Short',
			seoDescription: '',
		}),
	);
});

test('published items link to the site and warn when the slug changes', async () => {
	const row = { id: 3, title: 'P', slug: 'shop', tech: [], galleryIds: [], status: 'published', publishedAt: '2020-01-01T00:00:00.000Z' };
	handler = (_m, path) => ({ status: 200, body: { data: path === '/projects/3' ? row : [] } });
	at('/projects/3');
	expect((await screen.findByRole('link', { name: /View on site/ })).getAttribute('href')).toBe('/projects/shop/');
	fireEvent.change(screen.getByLabelText(/^Slug/), { target: { value: 'store' } });
	expect(screen.getByText(/The old address will stop working/).textContent).toContain('/projects/store/');
});

test('drafts say they are not public, and project delete names what goes with it', async () => {
	handler = (_m, path) => ({ status: 200, body: { data: path === '/projects/3' ? { id: 3, title: 'P', slug: 'p', tech: [], galleryIds: [], status: 'draft', publishedAt: null } : [] } });
	at('/projects/3');
	expect(await screen.findByText(/Not public yet/)).toBeTruthy();
	fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
	const dialog = await screen.findByRole('alertdialog');
	expect(dialog.textContent).toContain('Its case study and gallery are deleted too.');
	fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
	expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
});

test('confirming delete removes the item and returns to the list', async () => {
	handler = (method, path) =>
		method === 'DELETE' ? { status: 204 } : { status: 200, body: { data: path === '/skills/4' ? { id: 4, name: 'Go', category: 'Backend' } : [] } };
	at('/skills/4');
	fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
	fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
	await waitFor(() => expect(calls.some((c) => c.method === 'DELETE' && c.path === '/skills/4')).toBe(true));
	expect(await screen.findByRole('heading', { name: 'Skills' })).toBeTruthy();
});

const skillsApi = () => {
	const rows = [{ id: 4, name: 'Go', category: 'Backend', label: null as string | null }];
	handler = (method, path, body) => {
		if (method === 'POST') {
			const row = { id: 5, ...(body as { name: string; category: string; label: string }) };
			rows.push(row);
			return { status: 201, body: { data: row } };
		}
		return { status: 200, body: { data: path === '/skills' ? [...rows] : rows.find((r) => path === `/skills/${r.id}`) } };
	};
};

test('short forms open in a drawer over the list, which refreshes after saving', async () => {
	skillsApi();
	at('/skills');
	await screen.findByRole('link', { name: 'Go' });
	fireEvent.click(screen.getByRole('link', { name: 'New skill' }));
	const drawer = await screen.findByRole('dialog', { name: 'New skill' });
	expect(screen.getByText('Go')).toBeTruthy();
	fireEvent.change(within(drawer).getByLabelText(/^Name/), { target: { value: 'Rust' } });
	fireEvent.change(within(drawer).getByLabelText(/^Group/), { target: { value: 'Backend' } });
	fireEvent.click(within(drawer).getByRole('button', { name: 'Create' }));
	expect(await screen.findByRole('link', { name: 'Rust' })).toBeTruthy();
	expect(screen.queryByRole('dialog')).toBeNull();
	// Opening it again starts empty.
	fireEvent.click(screen.getByRole('link', { name: 'New skill' }));
	expect((within(await screen.findByRole('dialog')).getByLabelText(/^Name/) as HTMLInputElement).value).toBe('');
});

test('a drawer closes at once when unchanged, and asks before dropping changes', async () => {
	skillsApi();
	at('/skills');
	fireEvent.click(await screen.findByRole('link', { name: 'Go' }));
	await screen.findByLabelText(/^Name/);
	fireEvent.click(screen.getByRole('button', { name: 'Close' }));
	await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

	fireEvent.click(screen.getByRole('link', { name: 'Go' }));
	fireEvent.change(await screen.findByLabelText(/^Name/), { target: { value: 'Golang' } });
	fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
	fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Keep editing' }));
	expect((screen.getByLabelText(/^Name/) as HTMLInputElement).value).toBe('Golang');
	fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
	fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Discard' }));
	await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
	expect(calls.some((c) => c.method === 'PUT')).toBe(false);
});

test('a drawer stays open when saving fails', async () => {
	skillsApi();
	const ok = handler;
	handler = (method, path, body) =>
		method === 'POST' ? { status: 422, body: { error: { code: 'invalid', message: 'Check the fields', fields: { name: 'Required' } } } } : ok(method, path, body);
	at('/skills/new');
	fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
	expect(await within(screen.getByRole('dialog')).findByText('Required')).toBeTruthy();
});

test('the theme button switches dark mode and remembers it', async () => {
	handler = () => ({ status: 200, body: { data: [] } });
	at('/tags');
	fireEvent.click(await screen.findByRole('button', { name: 'Switch to dark mode' }));
	expect(document.documentElement.classList.contains('dark')).toBe(true);
	expect(localStorage.getItem('theme')).toBe('dark');
	fireEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }));
	expect(document.documentElement.classList.contains('dark')).toBe(false);
	expect(localStorage.getItem('theme')).toBe('light');
});
