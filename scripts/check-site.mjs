// Checks the built site for broken links and missing basics. Usage: node scripts/check-site.mjs [folder]
import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'node-html-parser';

const siteUrl = 'https://rahmattomy.com/';

/** @param {string} root Folder with the built site */
export function checkSite(root) {
	/** @type {string[]} */
	const problems = [];
	const files = globSync('**/*.html', { cwd: root })
		.map((file) => file.replaceAll('\\', '/'))
		.filter((file) => !file.startsWith('admin/'))
		.sort();
	const pages = new Map(files.map((file) => [file, parse(readFileSync(join(root, file), 'utf8'))]));
	const ids = new Map(
		[...pages].map(([file, doc]) => [file, doc.querySelectorAll('[id]').map((element) => element.getAttribute('id'))]),
	);

	/** @param {string} page @param {string} value @param {boolean} isLink */
	const checkUrl = (page, value, isLink) => {
		let url;
		let path;
		try {
			url = new URL(value, siteUrl + page.replace(/index\.html$/, ''));
			if (url.origin !== new URL(siteUrl).origin) return;
			path = decodeURIComponent(url.pathname);
		} catch {
			problems.push(`${page}: malformed URL ${value}`);
			return;
		}

		let target = path.slice(1);
		if (value.startsWith('#')) {
			target = page;
		} else if (path.endsWith('/')) {
			target += 'index.html';
		} else if (isLink && existsSync(join(root, target, 'index.html'))) {
			problems.push(`${page}: no trailing slash on ${value}`);
			return;
		}

		const file = join(root, target);
		if (!existsSync(file) || !statSync(file).isFile()) problems.push(`${page}: broken link ${value}`);
		else if (url.hash && !ids.get(target)?.includes(url.hash.slice(1))) problems.push(`${page}: no anchor ${value}`);
	};

	const titles = new Map();
	const descriptions = new Map();
	/** @param {Map<string, string>} seen @param {string | undefined} value @param {string} kind @param {string} page */
	const recordUnique = (seen, value, kind, page) => {
		if (!value) problems.push(`${page}: missing ${kind}`);
		else if (seen.has(value)) problems.push(`${page}: same ${kind} as ${seen.get(value)}`);
		else seen.set(value, page);
	};

	for (const [page, doc] of pages) {
		recordUnique(titles, doc.querySelector('title')?.text, 'title', page);
		recordUnique(descriptions, doc.querySelector('meta[name="description"]')?.getAttribute('content'), 'description', page);

		const headings = doc.querySelectorAll('h1').length;
		if (headings !== 1) problems.push(`${page}: ${headings} h1 elements`);

		const pageIds = ids.get(page) ?? [];
		for (const id of new Set(pageIds.filter((id, index) => pageIds.indexOf(id) !== index))) {
			problems.push(`${page}: duplicate id ${id}`);
		}

		for (const image of doc.querySelectorAll('img')) {
			if (!image.hasAttribute('alt')) problems.push(`${page}: image without alt`);
		}

		for (const element of doc.querySelectorAll('[href], [src], [srcset], [data-animated]')) {
			// Canonical URLs name the live page, which a 404 page does not have.
			if (element.getAttribute('rel') === 'canonical') continue;
			const isLink = element.rawTagName === 'a';
			const sources = (element.getAttribute('srcset') ?? '').split(',').map((source) => source.trim().split(/\s+/)[0]);
			const urls = [...['href', 'src', 'data-animated'].map((name) => element.getAttribute(name)), ...sources];
			for (const url of new Set(urls)) if (url) checkUrl(page, url, isLink);
		}

		const image = doc.querySelector('meta[property="og:image"]')?.getAttribute('content');
		if (image) checkUrl(page, image, false);
	}

	if (files.length === 0) problems.push(`no pages found in ${root}`);
	return { pages: files.length, problems };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const { pages, problems } = checkSite(process.argv[2] ?? 'dist/client');
	for (const problem of problems) console.error(problem);
	console.log(`${pages} pages, ${problems.length} problems`);
	process.exitCode = problems.length > 0 ? 1 : 0;
}
