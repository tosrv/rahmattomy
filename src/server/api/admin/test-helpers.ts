import { afterAll, beforeAll, beforeEach } from 'vitest';
import * as schema from '../../db/schema';
import { createTestDb } from '../../db/test-db';
import { createApp } from '../../app';

const ctx = { waitUntil() {}, passThroughOnException() {}, props: {} } as unknown as ExecutionContext;

/** A signed-in admin client over a fresh local D1. Call at the top of a test file. */
export function useAdmin() {
	const state = {} as { testDb: Awaited<ReturnType<typeof createTestDb>> };
	beforeAll(async () => {
		state.testDb = await createTestDb();
	});
	afterAll(() => state.testDb.dispose());
	beforeEach(async () => {
		const { postTags, tags, posts, projectImages, caseStudies, projects, profile, experiences, skills, categories, media } = schema;
		for (const table of [postTags, tags, posts, projectImages, caseStudies, projects, profile, experiences, skills, categories, media]) {
			await state.testDb.db.delete(table);
		}
		const { objects } = await state.testDb.media.list();
		if (objects.length) await state.testDb.media.delete(objects.map((o) => o.key));
	});

	const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
		const env = { SITE_ENV: 'staging', DB: state.testDb.d1, MEDIA: state.testDb.media } as unknown as Env;
		const isForm = body instanceof FormData;
		const init: RequestInit = {
			method,
			headers: { Origin: 'https://example.com', ...(isForm ? {} : { 'Content-Type': 'application/json' }), ...headers },
		};
		if (body !== undefined) init.body = isForm ? body : JSON.stringify(body);
		const res = await createApp(async () => new Response('site'), { devBypass: true }).fetch(
			new Request(`https://example.com${path}`, init),
			env,
			ctx,
		);
		const type = res.headers.get('content-type') ?? '';
		if (!type.includes('json')) return { status: res.status, body: undefined, res, bytes: new Uint8Array(await res.arrayBuffer()) };
		const text = await res.text();
		return { status: res.status, body: text ? JSON.parse(text) : undefined, res };
	};

	return {
		get db() {
			return state.testDb.db;
		},
		get media() {
			return state.testDb.media;
		},
		get: (path: string, headers?: Record<string, string>) => call('GET', path, undefined, headers),
		head: (path: string) => call('HEAD', path),
		upload: (form: FormData) => call('POST', '/api/admin/media', form),
		post: (path: string, body: unknown) => call('POST', path, body),
		put: (path: string, body: unknown) => call('PUT', path, body),
		del: (path: string) => call('DELETE', path),
		addMedia: async (path = 'a.webp') =>
			(await state.testDb.db.insert(schema.media).values({ path, filename: path, mimeType: 'image/webp', size: 1 }).returning())[0].id,
	};
}
