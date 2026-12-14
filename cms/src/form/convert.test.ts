import { expect, test } from 'vitest';
import { fromLocalInput, publishState, slugify, textToList, toLocalInput } from './convert';

test('slugify', () => {
	expect(slugify('  Héllo, World!! 2026 ')).toBe('hello-world-2026');
	expect(slugify('---')).toBe('');
});

test('local date round trip', () => {
	const iso = '2026-12-14T03:04:00.000Z';
	expect(fromLocalInput(toLocalInput(iso))).toBe(iso);
	expect(toLocalInput(null)).toBe('');
	expect(fromLocalInput('')).toBeNull();
});

test('list text', () => {
	expect(textToList(' Go, ,SQL ,')).toEqual(['Go', 'SQL']);
});

test('publish state', () => {
	const now = new Date('2026-12-14T00:00:00.000Z');
	expect(publishState('draft', null, now)).toBe('draft');
	expect(publishState('published', '2027-01-01T00:00:00.000Z', now)).toBe('scheduled');
	expect(publishState('published', '2026-01-01T00:00:00.000Z', now)).toBe('published');
});
