// Checks a running site for broken links and missing basics.
// Usage: node scripts/check-site.mjs [url]. Without a URL, it previews the latest build.
import { spawn, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { parse } from 'node-html-parser';

const siteUrl = 'https://rahmattomy.com';
const missingPage = '/this-page-does-not-exist/';

/**
 * Crawls from the home page and the sitemap.
 * @param {string} baseUrl Where the site is running, without a trailing slash
 */
export async function checkSite(baseUrl) {
	/** @type {string[]} */
	const problems = [];

	/** @typedef {{ status: number, location: string | null, doc: ReturnType<typeof parse> | undefined, ids: string[] }} Result */
	/** @type {Map<string, Promise<Result>>} */
	const results = new Map();
	/** @param {string} path */
	const load = (path) => {
		const known = results.get(path);
		if (known) return known;
		const result = (async () => {
			const response = await fetch(baseUrl + path, { redirect: 'manual' });
			const isHtml = response.headers.get('content-type')?.startsWith('text/html') ?? false;
			const doc = isHtml ? parse(await response.text()) : undefined;
			if (!doc) await response.body?.cancel();
			return {
				status: response.status,
				location: response.headers.get('location'),
				doc,
				ids: (doc?.querySelectorAll('[id]') ?? []).map((element) => element.getAttribute('id') ?? ''),
			};
		})();
		results.set(path, result);
		return result;
	};

	/** @type {string[]} */
	const queue = [];
	/** @param {string} path */
	const addPage = (path) => {
		if (!queue.includes(path)) queue.push(path);
	};

	/** @param {string} page @param {string} value @param {boolean} isLink */
	const checkUrl = async (page, value, isLink) => {
		let url;
		try {
			url = new URL(value, siteUrl + page);
			decodeURIComponent(url.pathname);
		} catch {
			problems.push(`${page}: malformed URL ${value}`);
			return;
		}
		if (url.origin !== siteUrl || /^\/(admin|api)\//.test(url.pathname)) return;

		const target = await load(url.pathname);
		const isSamePage = url.pathname === page;
		if (isLink && target.status >= 300 && target.status < 400 && target.location?.endsWith(`${url.pathname}/`)) {
			problems.push(`${page}: no trailing slash on ${value}`);
		} else if (target.status !== 200 && !isSamePage) {
			problems.push(`${page}: broken link ${value}`);
		} else if (url.hash && !target.ids.includes(decodeURIComponent(url.hash.slice(1)))) {
			problems.push(`${page}: no anchor ${value}`);
		} else if (isLink && target.doc) {
			addPage(url.pathname);
		}
	};

	const titles = new Map();
	const descriptions = new Map();
	/** @param {Map<string, string>} seen @param {string | undefined} value @param {string} kind @param {string} page */
	const recordUnique = (seen, value, kind, page) => {
		if (!value) problems.push(`${page}: missing ${kind}`);
		else if (seen.has(value)) problems.push(`${page}: same ${kind} as ${seen.get(value)}`);
		else seen.set(value, page);
	};

	addPage('/');
	const sitemap = await fetch(`${baseUrl}/sitemap-0.xml`);
	if (sitemap.ok) {
		for (const [, location] of (await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g)) {
			const path = new URL(location).pathname;
			if ((await load(path)).status === 200) addPage(path);
			else if (path !== '/') problems.push(`sitemap: broken link ${path}`);
		}
	} else {
		problems.push('sitemap: not found');
	}
	addPage(missingPage);

	for (const page of queue) {
		const { status, doc, ids } = await load(page);
		const expected = page === missingPage ? 404 : 200;
		if (status !== expected || !doc) {
			problems.push(`${page}: status ${status}`);
			continue;
		}

		recordUnique(titles, doc.querySelector('title')?.text, 'title', page);
		recordUnique(descriptions, doc.querySelector('meta[name="description"]')?.getAttribute('content'), 'description', page);

		const headings = doc.querySelectorAll('h1').length;
		if (headings !== 1) problems.push(`${page}: ${headings} h1 elements`);

		for (const id of new Set(ids.filter((id, index) => ids.indexOf(id) !== index))) {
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
			for (const url of new Set(urls)) if (url) await checkUrl(page, url, isLink);
		}

		const image = doc.querySelector('meta[property="og:image"]')?.getAttribute('content');
		if (image) await checkUrl(page, image, false);
	}

	return { pages: queue.length, problems };
}

/** Runs the latest build against local D1 while `callback` runs. @param {(url: string) => Promise<void>} callback */
async function withPreview(callback) {
	const url = 'http://localhost:4331';
	const isRunning = () => fetch(url).then(() => true, () => false);

	if (await isRunning()) throw new Error(`Something is already running on ${url}. Stop it first.`);
	const migration = spawnSync('npm', ['run', 'db:migrate'], { encoding: 'utf8' });
	if (migration.status !== 0) throw new Error(`Migrating local D1 failed.\n${migration.stdout}${migration.stderr}`);

	const preview = spawn('npx', ['astro', 'preview', '--port', '4331'], { stdio: 'ignore', detached: true });
	const stop = () => {
		try {
			if (preview.pid) process.kill(-preview.pid);
		} catch {
			// Already stopped.
		}
	};
	const interrupt = () => {
		stop();
		process.exit(1);
	};
	process.once('SIGINT', interrupt);
	process.once('SIGTERM', interrupt);

	try {
		for (let attempt = 0; !(await isRunning()); attempt++) {
			if (attempt === 60) throw new Error('The preview did not start. Run npm run build first.');
			await new Promise((resolve) => setTimeout(resolve, 500));
		}
		await callback(url);
	} finally {
		stop();
	}
}

/** @param {string} url */
async function report(url) {
	const { pages, problems } = await checkSite(url);
	for (const problem of problems) console.error(problem);
	console.log(`${pages} pages, ${problems.length} problems`);
	if (problems.includes('/: status 500')) console.log('Is local content imported? Try npm run db:reset.');
	process.exitCode = problems.length > 0 ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const url = process.argv[2]?.replace(/\/$/, '');
	await (url ? report(url) : withPreview(report));
}
