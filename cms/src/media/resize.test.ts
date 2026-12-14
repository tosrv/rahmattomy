import { expect, test } from 'vitest';
import { planResize } from './resize';

test('GIFs are never resized', () => {
	expect(planResize('image/gif', 4_000_000, 4000, 3000)).toEqual({ resize: false });
});

test('large images are scaled to 2000 px on the long side', () => {
	expect(planResize('image/jpeg', 3_000_000, 4000, 3000)).toEqual({ resize: true, width: 2000, height: 1500 });
	expect(planResize('image/png', 100, 1000, 4000)).toEqual({ resize: true, width: 500, height: 2000 });
});

test('small light images are left alone', () => {
	expect(planResize('image/webp', 200_000, 1200, 800)).toEqual({ resize: false });
});

test('heavy images are re-encoded at the same size', () => {
	expect(planResize('image/png', 2_000_000, 1200, 800)).toEqual({ resize: true, width: 1200, height: 800 });
});

test('unknown types go to the server as they are', () => {
	expect(planResize('image/svg+xml', 1_000, 100, 100)).toEqual({ resize: false });
});
