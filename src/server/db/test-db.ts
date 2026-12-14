import { globSync, readFileSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';
import { createDb } from './client';

/** A temporary local D1 database with every migration applied. For tests only. */
export async function createTestDb() {
	const proxy = await getPlatformProxy<{ DB: D1Database; MEDIA: R2Bucket }>({ configPath: 'wrangler.jsonc', persist: false });
	const d1 = proxy.env.DB;

	for (const file of globSync('migrations/*.sql').sort()) {
		for (const statement of readFileSync(file, 'utf8').split('--> statement-breakpoint')) {
			await d1.prepare(statement).run();
		}
	}

	return { d1, db: createDb(d1), media: proxy.env.MEDIA, dispose: () => proxy.dispose() };
}
