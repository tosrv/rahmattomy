import type { APIRoute } from 'astro';
import { content } from '../server/content';

const pages = ['/', '/about/', '/blog/', '/case-studies/', '/contact/', '/experience/', '/hire/', '/projects/', '/skills/'];

export const GET: APIRoute = async ({ site }) => {
	const [projects, caseStudies, posts] = await Promise.all([
		content.getProjects(),
		content.getCaseStudies(),
		content.getPosts(),
	]);
	const paths = [
		...pages,
		...projects.map((project) => `/projects/${project.slug}/`),
		...caseStudies.map((caseStudy) => `/case-studies/${caseStudy.slug}/`),
		...posts.map((post) => `/blog/${post.slug}/`),
	];
	const urls = paths.map((path) => `<url><loc>${new URL(path, site)}</loc></url>`).join('');

	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
		{ headers: { 'Content-Type': 'application/xml' } },
	);
};
