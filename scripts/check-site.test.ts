import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { checkSite } from './check-site.mjs';

let root: string;

const write = (file: string, text: string) => {
	mkdirSync(dirname(join(root, file)), { recursive: true });
	writeFileSync(join(root, file), text);
};
const page = (name: string, body: string, head = '') =>
	`<html><head><title>${name}</title><meta name="description" content="${name}">${head}</head><body><h1 id="top">${name}</h1>${body}</body></html>`;

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'check-site-'));
	write('hire/index.html', page('Hire', ''));
	write('og.png', '');
});
afterEach(() => rmSync(root, { recursive: true }));

test('accepts a healthy page', () => {
	write(
		'index.html',
		page(
			'Home',
			`<a href="/hire/">a</a> <a href="/hire/?x=1#top">b</a> <a href="#top">c</a> <a href="hire/">d</a>
			<a href="https://rahmattomy.com/hire/">e</a> <a href="https://example.com/nope">f</a> <a href="mailto:a@b.co">g</a>
			<img src="/og.png" alt="">`,
			'<link rel="canonical" href="https://rahmattomy.com/elsewhere/"><meta property="og:image" content="https://rahmattomy.com/og.png">',
		),
	);
	expect(checkSite(root)).toEqual({ pages: 2, problems: [] });
});

test.each([
	['a broken link', '<a href="/nope/">x</a>'],
	['a relative link', '<a href="nope/">x</a>'],
	['an absolute link to this site', '<a href="https://rahmattomy.com/nope/">x</a>'],
	['single quotes', "<a href='/nope/'>x</a>"],
	['no quotes', '<a href=/nope/>x</a>'],
	['a missing trailing slash', '<a href="/hire">x</a>'],
	['a malformed URL', '<a href="/%E0%A4%A/">x</a>'],
	['a missing anchor', '<a href="/hire/#zz">x</a>'],
	['a data-id mistaken for an id', '<a href="#zz">x</a><p data-id="zz">x</p>'],
	['duplicate ids', '<p id="top">x</p>'],
	['a missing srcset image', '<img src="/og.png" srcset="/og.png 1x, /nope.png 2x" alt="">'],
	['a missing animated preview', '<img src="/og.png" data-animated="/nope.webp" alt="">'],
	['an image without alt', '<img src="/og.png">'],
	['a second h1', '<h1>x</h1>'],
])('reports %s', (_name, body) => {
	write('index.html', page('Home', body));
	expect(checkSite(root).problems).toHaveLength(1);
});

test('reports a missing social image', () => {
	write('index.html', page('Home', '', '<meta property="og:image" content="https://rahmattomy.com/nope.png">'));
	expect(checkSite(root).problems).toHaveLength(1);
});

test('reports duplicate titles and descriptions', () => {
	write('index.html', page('Hire', ''));
	expect(checkSite(root).problems).toHaveLength(2);
});

test('reports an empty build', () => {
	expect(checkSite(join(root, 'missing')).problems).toHaveLength(1);
});
