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
	});

	const call = async (method: string, path: string, body?: unknown) => {
		const env = { SITE_ENV: 'staging', DB: state.testDb.d1 } as unknown as Env;
		const init: RequestInit = { method, headers: { Origin: 'https://example.com', 'Content-Type': 'application/json' } };
		if (body !== undefined) init.body = JSON.stringify(body);
		const res = await createApp(async () => new Response('site'), { devBypass: true }).fetch(
			new Request(`https://example.com${path}`, init),
			env,
			ctx,
		);
		const text = await res.text();
		return { status: res.status, body: text ? JSON.parse(text) : undefined };
	};

	return {
		get db() {
			return state.testDb.db;
		},
		get: (path: string) => call('GET', path),
		post: (path: string, body: unknown) => call('POST', path, body),
		put: (path: string, body: unknown) => call('PUT', path, body),
		del: (path: string) => call('DELETE', path),
		addMedia: async (path = 'a.webp') =>
			(await state.testDb.db.insert(schema.media).values({ path, filename: path, mimeType: 'image/webp', size: 1 }).returning())[0].id,
	};
}
