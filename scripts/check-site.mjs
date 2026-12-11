// Checks the built site for broken links and missing basics. Usage: node scripts/check-site.mjs [folder]
import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? 'dist/client';
const problems = [];
const titles = new Map();
const descriptions = new Map();

const pages = globSync('**/*.html', { cwd: root })
	.map((file) => file.replaceAll('\\', '/'))
	.filter((file) => !file.startsWith('admin/'))
	.sort();

const decode = (text) =>
	text.replaceAll('&#38;', '&').replaceAll('&amp;', '&').replaceAll('&#39;', "'").replaceAll('&quot;', '"');
const attribute = (tag, name) => {
	const match = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
	return match ? decode(match[1]) : undefined;
};
const hasId = (file, id) => readFileSync(file, 'utf8').includes(`id="${id}"`);

const recordUnique = (seen, value, kind, page) => {
	if (!value) problems.push(`${page}: missing ${kind}`);
	else if (seen.has(value)) problems.push(`${page}: same ${kind} as ${seen.get(value)}`);
	else seen.set(value, page);
};

const checkUrl = (url, page, isLink) => {
	if (url.startsWith('#')) {
		if (url.length > 1 && !hasId(join(root, page), url.slice(1))) problems.push(`${page}: no anchor ${url}`);
		return;
	}
	if (!url.startsWith('/') || url.startsWith('//')) return;

	const [, path, anchor] = url.match(/^([^?#]*)(?:\?[^#]*)?(?:#(.*))?$/);
	const file = join(root, decodeURIComponent(path));
	const isFile = existsSync(file) && statSync(file).isFile();
	if (isFile) return;

	if (isLink && !path.endsWith('/')) problems.push(`${page}: no trailing slash on ${url}`);
	const target = join(file, 'index.html');
	if (!existsSync(target)) problems.push(`${page}: broken link ${url}`);
	else if (anchor && !hasId(target, anchor)) problems.push(`${page}: no anchor ${url}`);
};

for (const page of pages) {
	const html = readFileSync(join(root, page), 'utf8');

	const headings = html.match(/<h1[\s>]/g)?.length ?? 0;
	if (headings !== 1) problems.push(`${page}: ${headings} h1 elements`);

	recordUnique(titles, html.match(/<title>(.*?)<\/title>/)?.[1], 'title', page);
	const description = (html.match(/<meta [^>]*>/g) ?? []).find((tag) => attribute(tag, 'name') === 'description');
	recordUnique(descriptions, description && attribute(description, 'content'), 'description', page);

	for (const tag of html.match(/<(?:a|img|link|script|source)\s[^>]*>/g) ?? []) {
		const isLink = tag.startsWith('<a');
		const url = attribute(tag, 'href') ?? attribute(tag, 'src') ?? attribute(tag, 'srcset');
		if (url) checkUrl(url, page, isLink);
		if (tag.startsWith('<img') && attribute(tag, 'alt') === undefined && !/\salt[\s>]/.test(tag)) {
			problems.push(`${page}: image without alt`);
		}
	}
}

if (pages.length === 0) problems.push(`no pages found in ${root}`);
for (const problem of problems) console.error(problem);
console.log(`${pages.length} pages, ${problems.length} problems`);
process.exitCode = problems.length > 0 ? 1 : 0;
