// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
		const body = init.body ? JSON.parse(String(init.body)) : undefined;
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
	expect(await screen.findByText('2 published, 0 scheduled, 1 drafts')).toBeTruthy();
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
	handler = (method, _path, body) => ({ status: 200, body: { data: method === 'PUT' ? { ...row, ...(body as object) } : row } });
	at('/experience/5');
	const tech = (await screen.findByLabelText(/^Tech/)) as HTMLInputElement;
	expect(tech.value).toBe('Go, SQL');
	fireEvent.change(tech, { target: { value: 'Go, Rust' } });
	fireEvent.click(screen.getByRole('button', { name: 'Save' }));
	expect(await screen.findByText('Saved.')).toBeTruthy();
	expect(calls.at(-1)).toMatchObject({ method: 'PUT', path: '/experience/5', body: { tech: ['Go', 'Rust'], endMonth: '' } });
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
