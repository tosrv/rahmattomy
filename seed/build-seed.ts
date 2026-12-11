// Builds SQL for the first content import. Usage: node seed/build-seed.ts <output file>
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { renderMarkdown } from '../src/lib/markdown.ts';
import { caseStudies } from './case-studies.ts';
import { experience } from './experience.ts';
import { profile } from './profile.ts';
import { projects } from './projects.ts';
import { skillGroups } from './skills.ts';

const sizes: Record<string, [width: number, height: number]> = {
	'u-short': [800, 450],
	'yellow-store': [960, 540],
};

/** SQL used as it is, such as a subquery. */
class Raw {
	sql: string;
	constructor(sql: string) {
		this.sql = sql;
	}
}

type Value = string | number | boolean | null | undefined | object;

function toSql(value: Value): string {
	if (value === null || value === undefined) return 'NULL';
	if (value instanceof Raw) return value.sql;
	if (typeof value === 'number') return String(value);
	if (typeof value === 'boolean') return value ? '1' : '0';
	const text = typeof value === 'string' ? value : JSON.stringify(value);
	return `'${text.replaceAll("'", "''")}'`;
}

const insert = (table: string, row: Record<string, Value>) =>
	`INSERT INTO ${table} (${Object.keys(row).join(', ')}) VALUES (${Object.values(row).map(toSql).join(', ')})`;

const idOf = (table: string, column: string, value: string) =>
	new Raw(`(SELECT id FROM ${table} WHERE ${column} = ${toSql(value)})`);

const toIso = (date: string) => new Date(date).toISOString();

export function buildSeedStatements(): string[] {
	const biography = profile.biography.join('\n\n');

	return [
		// First on purpose: its fixed ID makes a second import fail before it changes anything.
		insert('profile', {
			id: 1,
			name: profile.name,
			role: profile.role,
			biography,
			biography_html: renderMarkdown(biography),
			email: profile.email,
			location: profile.location,
			resume_url: profile.resumeUrl,
			social_links: profile.socialLinks,
		}),
		insert('categories', { name: 'Web application', slug: 'web-application', kind: 'project' }),
		...projects.flatMap((project, index) => [
			...[project.image, project.preview].map((path) =>
				insert('media', {
					path,
					filename: path.split('/').at(-1),
					mime_type: 'image/webp',
					size: statSync(`public${path}`).size,
					width: sizes[project.slug][0],
					height: sizes[project.slug][1],
					alt: project.title,
				}),
			),
			insert('projects', {
				title: project.title,
				slug: project.slug,
				subtitle: project.subtitle,
				description: project.description,
				thumbnail_id: idOf('media', 'path', project.image),
				preview_id: idOf('media', 'path', project.preview),
				category_id: idOf('categories', 'name', project.category),
				tech: project.tags,
				live_url: project.demo,
				repo_url: project.repo,
				featured: project.featured,
				sort_order: index + 1,
				status: project.status,
				published_at: toIso(project.publishedAt),
			}),
		]),
		...caseStudies.map((caseStudy) =>
			insert('case_studies', {
				project_id: idOf('projects', 'slug', caseStudy.projectSlug),
				title: caseStudy.title,
				slug: caseStudy.slug,
				summary: caseStudy.summary,
				sections: Object.fromEntries(
					Object.entries(caseStudy.sections).map(([key, markdown]) => [key, { markdown, html: renderMarkdown(markdown) }]),
				),
				status: caseStudy.status,
				published_at: toIso(caseStudy.publishedAt),
			}),
		),
		...experience.map((job, index) => {
			const description = job.highlights.map((highlight) => `- ${highlight}`).join('\n');
			return insert('experiences', {
				company: job.company,
				position: job.role,
				location: job.location,
				start_month: job.startMonth,
				end_month: job.endMonth,
				description,
				description_html: renderMarkdown(description),
				tech: job.tags ?? [],
				sort_order: index + 1,
			});
		}),
		...skillGroups
			.flatMap((group) => group.skills.map((name) => ({ name, category: group.category })))
			.map((skill, index) => insert('skills', { ...skill, sort_order: index + 1 })),
	];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const file = process.argv[2];
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, `${buildSeedStatements().join(';\n')};\n`);
}
