import { expect, test, vi } from 'vitest';
import { createApp } from './app';

const ctx = { waitUntil() {}, passThroughOnException() {}, props: {} } as unknown as ExecutionContext;
const assets = { fetch: vi.fn(async () => new Response('cms')) };
const env = { SITE_ENV: 'staging', ASSETS: assets } as unknown as Env;
const site = async () => new Response('astro');
const get = (path: string, render = site, e = env) =>
	createApp(render).fetch(new Request(`https://example.com${path}`), e, ctx);

test('health returns ok', async () => {
	const res = await get('/api/public/health');
	expect(res.status).toBe(200);
	expect(await res.json()).toEqual({ status: 'ok' });
});

test.each(['/api', '/api/nope', '/api/public/nope'])('%s returns JSON 404', async (path) => {
	const res = await get(path);
	expect(res.status).toBe(404);
	expect(await res.json()).toEqual({ error: { code: 'not_found', message: 'Not found' } });
});

test.each(['/', '/hire/', '/apiary'])('%s goes to Astro', async (path) => {
	expect(await (await get(path)).text()).toBe('astro');
});

test('exceptions do not leak details', async () => {
	const res = await get('/', async () => { throw new Error('secret detail'); });
	expect(res.status).toBe(500);
	expect(await res.json()).toEqual({ error: { code: 'internal_error', message: 'Something went wrong' } });
});

test('only non-production responses are noindex', async () => {
	expect((await get('/')).headers.get('x-robots-tag')).toBe('noindex');
	const production = { ...env, SITE_ENV: 'production' } as unknown as Env;
	expect((await get('/', site, production)).headers.get('x-robots-tag')).toBeNull();
});


test.each(['/admin/projects', '/admin/projects/1'])('%s loads the CMS', async (path) => {
	assets.fetch.mockClear();
	const res = await get(path);
	expect(await res.text()).toBe('cms');
	const [request] = assets.fetch.mock.calls[0] as unknown as [Request];
	expect(new URL(request.url).pathname).toBe('/admin/');
});

test('missing CMS files return 404', async () => {
	expect((await get('/admin/assets/old.js')).status).toBe(404);
});

test('/administrator goes to Astro', async () => {
	expect(await (await get('/administrator')).text()).toBe('astro');
});

test.each(['/%E0%A4%A/', '/projects/%ff/'])('malformed URL %s shows the 404 page', async (path) => {
	const render = vi.fn(async () => new Response('not found', { status: 404 }));
	const res = await get(path, render);
	expect(res.status).toBe(404);
	const [request] = render.mock.calls[0] as unknown as [Request];
	expect(new URL(request.url).pathname).toBe('/malformed-url/');
});

const send = (path: string, init: RequestInit, devBypass: boolean) =>
	createApp(site, { devBypass }).fetch(new Request(`https://example.com${path}`, init), env, ctx);

test('admin API is closed without sign-in', async () => {
	const res = await send('/api/admin/me', {}, false);
	expect(res.status).toBe(401);
	expect(await res.json()).toMatchObject({ error: { code: 'unauthorized' } });
});

test('dev bypass signs in as the dev user', async () => {
	const res = await send('/api/admin/me', {}, true);
	expect(res.status).toBe(200);
	expect(res.headers.get('cache-control')).toBe('no-store');
	expect(await res.json()).toEqual({ data: { email: 'dev@localhost' } });
});

test.each([undefined, 'https://evil.example'])('writes from origin %s are blocked', async (origin) => {
	const headers = origin ? { Origin: origin } : undefined;
	const res = await send('/api/admin/me', { method: 'POST', headers }, true);
	expect(res.status).toBe(403);
});

test('same-origin writes pass the origin check', async () => {
	const res = await send('/api/admin/nope', { method: 'POST', headers: { Origin: 'https://example.com' } }, true);
	expect(res.status).toBe(404);
});
