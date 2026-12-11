import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, extname, join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { checkSite } from './check-site.mjs';

let root: string;
let server: Server;
let baseUrl: string;
let requests: string[];

const write = (file: string, text: string) => {
	mkdirSync(dirname(join(root, file)), { recursive: true });
	writeFileSync(join(root, file), text);
};
const page = (name: string, body: string, head = '') =>
	`<html><head><title>${name}</title><meta name="description" content="${name}">${head}</head><body><h1 id="top">${name}</h1>${body}</body></html>`;

const sitemap = (...paths: string[]) =>
	write('sitemap-0.xml', `<urlset>${paths.map((path) => `<url><loc>https://rahmattomy.com${path}</loc></url>`).join('')}</urlset>`);

beforeEach(async () => {
	root = mkdtempSync(join(tmpdir(), 'check-site-'));
	write('hire/index.html', page('Hire', ''));
	write('404.html', page('Not found', ''));
	write('og.png', '');
	sitemap('/', '/hire/');

	requests = [];
	server = createServer((req, res) => {
		const path = req.url ?? '/';
		requests.push(path);
		const file = join(root, path);
		if (path === '/crash/') return res.writeHead(500).end();
		if (!path.endsWith('/') && existsSync(file) && statSync(file).isDirectory()) {
			return res.writeHead(301, { location: `${path}/` }).end();
		}
		const target = path.endsWith('/') ? join(file, 'index.html') : file;
		const found = existsSync(target);
		const type = !found || extname(target) === '.html' ? 'text/html' : 'application/octet-stream';
		res.writeHead(found ? 200 : 404, { 'content-type': type }).end(readFileSync(found ? target : join(root, '404.html')));
	});
	await new Promise<void>((resolve) => server.listen(0, resolve));
	baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterEach(async () => {
	server.closeAllConnections();
	await new Promise((resolve) => server.close(resolve));
	rmSync(root, { recursive: true });
});

test('accepts a healthy page', async () => {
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
	expect(await checkSite(baseUrl)).toEqual({ pages: 3, problems: [] });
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
])('reports %s', async (_name, body) => {
	write('index.html', page('Home', body));
	expect((await checkSite(baseUrl)).problems).toHaveLength(1);
});

test('reports a missing social image', async () => {
	write('index.html', page('Home', '', '<meta property="og:image" content="https://rahmattomy.com/nope.png">'));
	expect((await checkSite(baseUrl)).problems).toHaveLength(1);
});

test('reports duplicate titles and descriptions', async () => {
	write('index.html', page('Hire', ''));
	expect((await checkSite(baseUrl)).problems).toHaveLength(2);
});

test('reports a missing home page', async () => {
	expect((await checkSite(baseUrl)).problems).toHaveLength(1);
});

test('checks pages that are only linked', async () => {
	write('index.html', page('Home', '<a href="/hidden/">x</a>'));
	write('hidden/index.html', page('Hidden', '<a href="/nope/">x</a>'));
	expect((await checkSite(baseUrl)).problems).toEqual(['/hidden/: broken link /nope/']);
});

test.each(['/nope/', '/crash/'])('reports sitemap page %s', async (path) => {
	write('index.html', page('Home', ''));
	sitemap('/', '/hire/', path);
	expect((await checkSite(baseUrl)).problems).toEqual([`sitemap: broken link ${path}`]);
});

test('leaves the CMS and API alone', async () => {
	write('index.html', page('Home', '<a href="/admin/">x</a> <a href="/api/public/health">x</a>'));
	expect((await checkSite(baseUrl)).problems).toEqual([]);
	expect(requests.filter((path) => /^\/(admin|api)/.test(path))).toEqual([]);
});
