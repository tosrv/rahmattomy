import { sql } from 'drizzle-orm';
import { check, index, integer, primaryKey, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import type { Link, SectionKey } from '../../data/types';

const now = sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`;

const base = {
	id: integer('id').primaryKey({ autoIncrement: true }),
	createdAt: text('created_at').notNull().default(now),
	updatedAt: text('updated_at')
		.notNull()
		.default(now)
		.$onUpdate(() => new Date().toISOString()),
};

// Dates must come from toISOString(): they are compared as text.
const publishing = {
	status: text('status', { enum: ['draft', 'published'] }).notNull().default('draft'),
	publishedAt: text('published_at'),
	seoTitle: text('seo_title'),
	seoDescription: text('seo_description'),
};

const sortOrder = integer('sort_order').notNull().default(0);

export const media = sqliteTable('media', {
	...base,
	path: text('path').notNull().unique(),
	filename: text('filename').notNull(),
	mimeType: text('mime_type').notNull(),
	size: integer('size').notNull(),
	width: integer('width'),
	height: integer('height'),
	alt: text('alt').notNull().default(''),
});

export const categories = sqliteTable(
	'categories',
	{
		...base,
		name: text('name').notNull(),
		slug: text('slug').notNull(),
		kind: text('kind', { enum: ['project', 'post'] }).notNull(),
	},
	(table) => [
		uniqueIndex('categories_kind_slug').on(table.kind, table.slug),
		check('categories_kind', sql`${table.kind} in ('project', 'post')`),
	],
);

export const tags = sqliteTable('tags', {
	...base,
	name: text('name').notNull(),
	slug: text('slug').notNull().unique(),
});

/** Has exactly one row. */
export const profile = sqliteTable(
	'profile',
	{
		...base,
		id: integer('id').primaryKey(),
		name: text('name').notNull(),
		role: text('role').notNull(),
		biography: text('biography').notNull(),
		biographyHtml: text('biography_html').notNull(),
		imageId: integer('image_id').references(() => media.id, { onDelete: 'restrict' }),
		email: text('email').notNull(),
		location: text('location').notNull(),
		resumeUrl: text('resume_url'),
		socialLinks: text('social_links', { mode: 'json' }).$type<Link[]>().notNull(),
	},
	(table) => [check('profile_single_row', sql`${table.id} = 1`)],
);

export const projects = sqliteTable(
	'projects',
	{
		...base,
		title: text('title').notNull(),
		slug: text('slug').notNull().unique(),
		subtitle: text('subtitle'),
		description: text('description').notNull(),
		year: integer('year'),
		thumbnailId: integer('thumbnail_id').references(() => media.id, { onDelete: 'restrict' }),
		previewId: integer('preview_id').references(() => media.id, { onDelete: 'restrict' }),
		categoryId: integer('category_id').references(() => categories.id, { onDelete: 'restrict' }),
		tech: text('tech', { mode: 'json' }).$type<string[]>().notNull(),
		liveUrl: text('live_url'),
		repoUrl: text('repo_url'),
		featured: integer('featured', { mode: 'boolean' }).notNull().default(false),
		sortOrder,
		...publishing,
	},
	(table) => [
		index('projects_public').on(table.status, table.publishedAt),
		check('projects_status', sql`${table.status} in ('draft', 'published')`),
	],
);

export const projectImages = sqliteTable(
	'project_images',
	{
		...base,
		projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
		mediaId: integer('media_id').notNull().references(() => media.id, { onDelete: 'restrict' }),
		sortOrder,
	},
	(table) => [index('project_images_project').on(table.projectId)],
);

export const caseStudies = sqliteTable(
	'case_studies',
	{
		...base,
		projectId: integer('project_id').notNull().unique().references(() => projects.id, { onDelete: 'cascade' }),
		title: text('title').notNull(),
		slug: text('slug').notNull().unique(),
		summary: text('summary').notNull(),
		coverId: integer('cover_id').references(() => media.id, { onDelete: 'restrict' }),
		sections: text('sections', { mode: 'json' })
			.$type<Partial<Record<SectionKey, { markdown: string; html: string }>>>()
			.notNull(),
		...publishing,
	},
	(table) => [
		index('case_studies_public').on(table.status, table.publishedAt),
		check('case_studies_status', sql`${table.status} in ('draft', 'published')`),
	],
);

export const experiences = sqliteTable('experiences', {
	...base,
	company: text('company').notNull(),
	position: text('position').notNull(),
	employmentType: text('employment_type'),
	location: text('location').notNull(),
	startMonth: text('start_month').notNull(),
	endMonth: text('end_month'),
	description: text('description').notNull(),
	descriptionHtml: text('description_html').notNull(),
	tech: text('tech', { mode: 'json' }).$type<string[]>().notNull(),
	sortOrder,
});

export const skills = sqliteTable('skills', {
	...base,
	name: text('name').notNull(),
	category: text('category').notNull(),
	label: text('label'),
	sortOrder,
});

export const posts = sqliteTable(
	'posts',
	{
		...base,
		title: text('title').notNull(),
		slug: text('slug').notNull().unique(),
		excerpt: text('excerpt').notNull(),
		markdown: text('markdown').notNull(),
		html: text('html').notNull(),
		coverId: integer('cover_id').references(() => media.id, { onDelete: 'restrict' }),
		categoryId: integer('category_id').references(() => categories.id, { onDelete: 'restrict' }),
		featured: integer('featured', { mode: 'boolean' }).notNull().default(false),
		...publishing,
	},
	(table) => [
		index('posts_public').on(table.status, table.publishedAt),
		check('posts_status', sql`${table.status} in ('draft', 'published')`),
	],
);

export const postTags = sqliteTable(
	'post_tags',
	{
		postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
		tagId: integer('tag_id').notNull().references(() => tags.id, { onDelete: 'cascade' }),
	},
	(table) => [primaryKey({ columns: [table.postId, table.tagId] })],
);
