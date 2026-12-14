import { expect, test } from 'vitest';
import { fixtures } from './fixtures';
import { sniffImage } from './sniff';

test.each([
	['png', fixtures.png(640, 480), { mimeType: 'image/png', ext: 'png' }],
	['gif', fixtures.gif(320, 200), { mimeType: 'image/gif', ext: 'gif' }],
	['jpeg', fixtures.jpeg(1200, 800), { mimeType: 'image/jpeg', ext: 'jpg' }],
	['webp lossy', fixtures.webpLossy(300, 150), { mimeType: 'image/webp', ext: 'webp' }],
	['webp lossless', fixtures.webpLossless(1001, 777), { mimeType: 'image/webp', ext: 'webp' }],
	['webp extended', fixtures.webpExtended(4000, 3000), { mimeType: 'image/webp', ext: 'webp' }],
])('%s', (_name, bytes, kind) => {
	const result = sniffImage(bytes)!;
	expect(result).toMatchObject(kind);
	expect(result.width).toBeGreaterThan(0);
});

test('reads dimensions', () => {
	expect(sniffImage(fixtures.png(640, 480))).toMatchObject({ width: 640, height: 480 });
	expect(sniffImage(fixtures.gif(320, 200))).toMatchObject({ width: 320, height: 200 });
	expect(sniffImage(fixtures.jpeg(1200, 800))).toMatchObject({ width: 1200, height: 800 });
	expect(sniffImage(fixtures.webpLossy(300, 150))).toMatchObject({ width: 300, height: 150 });
	expect(sniffImage(fixtures.webpLossless(1001, 777))).toMatchObject({ width: 1001, height: 777 });
	expect(sniffImage(fixtures.webpExtended(4000, 3000))).toMatchObject({ width: 4000, height: 3000 });
});

test.each([
	['svg', new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')],
	['html', new TextEncoder().encode('<!doctype html><script>alert(1)</script>')],
	['empty', new Uint8Array()],
	['truncated png', fixtures.png(1, 1).slice(0, 12)],
	['truncated jpeg', fixtures.jpeg(1, 1).slice(0, 8)],
])('rejects %s', (_name, bytes) => {
	expect(sniffImage(bytes)).toBeNull();
});
