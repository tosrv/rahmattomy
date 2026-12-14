import { expect, test } from 'vitest';
import { useAdmin } from './admin/test-helpers';

const admin = useAdmin();

test('serves an R2 object with its type and a long cache', async () => {
	await admin.media.put('abcdefgh12.webp', new Uint8Array([1, 2, 3]), { httpMetadata: { contentType: 'image/webp' } });
	const res = await admin.get('/media/abcdefgh12.webp');
	expect(res.status).toBe(200);
	expect([...res.bytes!]).toEqual([1, 2, 3]);
	expect(res.res.headers.get('content-type')).toBe('image/webp');
	expect(res.res.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
	expect(res.res.headers.get('x-content-type-options')).toBe('nosniff');

	const etag = res.res.headers.get('etag')!;
	expect(etag).toBeTruthy();
	expect((await admin.get('/media/abcdefgh12.webp', { 'If-None-Match': etag })).status).toBe(304);
	expect((await admin.head('/media/abcdefgh12.webp')).status).toBe(200);
});

test.each(['/media/missing.webp', '/media/', '/media/a/b.webp', '/media/..%2Fx'])('%s is 404', async (path) => {
	expect((await admin.get(path)).status).toBe(404);
});
