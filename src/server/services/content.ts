import { and, asc, desc, eq, inArray, lte, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';
import {
	caseStudySections,
	type CaseStudy,
	type Experience,
	type GalleryImage,
	type Post,
	type Profile,
	type Project,
	type SkillGroup,
} from '../../data/types';
import type { Db } from '../db/client';
import { caseStudies, categories, experiences, media, posts, postTags, profile, projectImages, projects, skills, tags } from '../db/schema';

const thumbnail = alias(media, 'thumbnail');
const preview = alias(media, 'preview');
const cover = alias(media, 'cover');

const seoFor = (row: { seoTitle: string | null; seoDescription: string | null }, title: string, description: string) => ({
	title: row.seoTitle || title,
	description: row.seoDescription || description,
});

/** Public content. Drafts and scheduled items never leave this service. */
export function createContent(db: Db, now: () => Date) {
	const isPublic = (table: typeof projects | typeof caseStudies | typeof posts) =>
		and(eq(table.status, 'published'), lte(table.publishedAt, now().toISOString()));

	async function findProjects(where?: SQL): Promise<Project[]> {
		const rows = await db
			.select({ project: projects, category: categories.name, image: thumbnail.path, preview: preview.path })
			.from(projects)
			.leftJoin(categories, eq(categories.id, projects.categoryId))
			.leftJoin(thumbnail, eq(thumbnail.id, projects.thumbnailId))
			.leftJoin(preview, eq(preview.id, projects.previewId))
			.where(and(isPublic(projects), where))
			.orderBy(asc(projects.sortOrder), asc(projects.id));

		return rows.map(({ project, ...row }) => ({
			slug: project.slug,
			title: project.title,
			subtitle: project.subtitle ?? undefined,
			description: project.description,
			category: row.category ?? undefined,
			tags: project.tech,
			year: project.year ?? undefined,
			image: row.image ?? undefined,
			preview: row.preview ?? undefined,
			demo: project.liveUrl ?? undefined,
			repo: project.repoUrl ?? undefined,
			featured: project.featured,
			publishedAt: project.publishedAt!,
			seo: seoFor(project, project.title, project.description),
		}));
	}

	async function findCaseStudies(where?: SQL): Promise<CaseStudy[]> {
		const rows = await db
			.select({
				caseStudy: caseStudies,
				projectSlug: projects.slug,
				projectTitle: projects.title,
				cover: sql<string | null>`coalesce(${cover.path}, ${thumbnail.path})`,
			})
			.from(caseStudies)
			.innerJoin(projects, and(eq(projects.id, caseStudies.projectId), isPublic(projects)))
			.leftJoin(cover, eq(cover.id, caseStudies.coverId))
			.leftJoin(thumbnail, eq(thumbnail.id, projects.thumbnailId))
			.where(and(isPublic(caseStudies), where))
			.orderBy(asc(projects.sortOrder), asc(projects.id));

		return rows.map(({ caseStudy, ...row }) => ({
			slug: caseStudy.slug,
			projectSlug: row.projectSlug,
			projectTitle: row.projectTitle,
			title: caseStudy.title,
			summary: caseStudy.summary,
			cover: row.cover ?? undefined,
			sections: caseStudySections.flatMap(([key, title]) => {
				const html = caseStudy.sections[key]?.html;
				return html ? [{ key, title, html }] : [];
			}),
			publishedAt: caseStudy.publishedAt!,
			seo: seoFor(caseStudy, caseStudy.title, caseStudy.summary),
		}));
	}

	async function findPosts(where?: SQL): Promise<Post[]> {
		const matches = and(isPublic(posts), where);
		const [rows, tagRows] = await Promise.all([
			db
				.select({ post: posts, category: categories.name, cover: cover.path })
				.from(posts)
				.leftJoin(categories, eq(categories.id, posts.categoryId))
				.leftJoin(cover, eq(cover.id, posts.coverId))
				.where(matches)
				.orderBy(desc(posts.publishedAt), desc(posts.id)),
			db
				.select({ postId: postTags.postId, name: tags.name })
				.from(postTags)
				.innerJoin(tags, eq(tags.id, postTags.tagId))
				.where(inArray(postTags.postId, db.select({ id: posts.id }).from(posts).where(matches)))
				.orderBy(asc(tags.name)),
		]);

		return rows.map(({ post, ...row }) => ({
			slug: post.slug,
			title: post.title,
			excerpt: post.excerpt,
			html: post.html,
			category: row.category ?? undefined,
			tags: tagRows.filter((tag) => tag.postId === post.id).map((tag) => tag.name),
			cover: row.cover ?? undefined,
			publishedAt: post.publishedAt!,
			seo: seoFor(post, post.title, post.excerpt),
		}));
	}

	return {
		async getProfile(): Promise<Profile> {
			const [row] = await db
				.select({ profile, image: media.path })
				.from(profile)
				.leftJoin(media, eq(media.id, profile.imageId));
			if (!row) throw new Error('No profile in the database');
			return {
				name: row.profile.name,
				role: row.profile.role,
				biographyHtml: row.profile.biographyHtml,
				image: row.image ?? undefined,
				email: row.profile.email,
				location: row.profile.location,
				resumeUrl: row.profile.resumeUrl ?? undefined,
				socialLinks: row.profile.socialLinks,
			};
		},

		getProjects: () => findProjects(),
		getFeaturedProjects: () => findProjects(eq(projects.featured, true)),
		async getProject(slug: string): Promise<(Project & { gallery: GalleryImage[] }) | undefined> {
			const [[project], gallery] = await Promise.all([
				findProjects(eq(projects.slug, slug)),
				db
					.select({ src: media.path, alt: media.alt, width: media.width, height: media.height })
					.from(projectImages)
					.innerJoin(projects, eq(projects.id, projectImages.projectId))
					.innerJoin(media, eq(media.id, projectImages.mediaId))
					.where(eq(projects.slug, slug))
					.orderBy(asc(projectImages.sortOrder), asc(projectImages.id)),
			]);
			if (!project) return undefined;
			return { ...project, gallery: gallery.map((g) => ({ src: g.src, alt: g.alt, width: g.width ?? undefined, height: g.height ?? undefined })) };
		},

		getCaseStudies: () => findCaseStudies(),
		getCaseStudy: async (slug: string): Promise<CaseStudy | undefined> =>
			(await findCaseStudies(eq(caseStudies.slug, slug)))[0],
		getCaseStudyForProject: async (projectSlug: string): Promise<CaseStudy | undefined> =>
			(await findCaseStudies(eq(projects.slug, projectSlug)))[0],

		async getExperience(): Promise<Experience[]> {
			const rows = await db.select().from(experiences).orderBy(asc(experiences.sortOrder), asc(experiences.id));
			return rows.map((row) => ({
				company: row.company,
				role: row.position,
				location: row.location,
				startMonth: row.startMonth,
				endMonth: row.endMonth ?? undefined,
				descriptionHtml: row.descriptionHtml,
				tags: row.tech,
			}));
		},

		async getSkillGroups(): Promise<SkillGroup[]> {
			const rows = await db.select().from(skills).orderBy(asc(skills.sortOrder), asc(skills.id));
			const groups = new Map<string, string[]>();
			for (const row of rows) groups.set(row.category, [...(groups.get(row.category) ?? []), row.name]);
			return [...groups].map(([category, names]) => ({ category, skills: names }));
		},

		getPosts: () => findPosts(),
		getPost: async (slug: string): Promise<Post | undefined> => (await findPosts(eq(posts.slug, slug)))[0],
	};
}

export type Content = ReturnType<typeof createContent>;
