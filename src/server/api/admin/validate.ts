import type { Context } from 'hono';
import { z } from 'zod';
import { caseStudySections, type SectionKey } from '../../../data/types';
import { ApiError } from '../errors';

const MAX_BODY = 512 * 1024;

/** Reads and validates a JSON body. Throws 400, 413 or 422 with one message per field. */
export async function parseBody<T extends z.ZodType>(c: Context, schema: T): Promise<z.output<T>> {
	if (Number(c.req.header('Content-Length') ?? 0) > MAX_BODY) throw new ApiError(413, 'too_large', 'Request is too large');
	let body: unknown;
	try {
		body = await c.req.json();
	} catch {
		throw new ApiError(400, 'bad_request', 'Body must be JSON');
	}
	const result = schema.safeParse(body);
	if (!result.success) {
		const fields: Record<string, string> = {};
		for (const issue of result.error.issues) fields[issue.path.join('.') || '_'] ??= issue.message;
		throw new ApiError(422, 'invalid', 'Check the highlighted fields', fields);
	}
	return result.data;
}

/** Empty strings from forms mean "no value". */
const blankToNull = (value: unknown) => (typeof value === 'string' && value.trim() === '' ? null : value);

export const text = (max: number) => z.string().trim().max(max, `At most ${max} characters`);
export const required = (max: number) => text(max).min(1, 'Required');
export const optionalText = (max: number) => z.preprocess(blankToNull, text(max).nullable()).default(null);

export const slug = z
	.string()
	.trim()
	.min(1, 'Required')
	.max(80, 'At most 80 characters')
	.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens');

export const link = z
	.string()
	.trim()
	.max(500, 'At most 500 characters')
	.regex(/^(https:\/\/[^\s]+|mailto:[^\s]+|\/(?!\/)[^\s]*)$/, 'Use an https, mailto or site link');
export const optionalLink = z.preprocess(blankToNull, link.nullable()).default(null);

export const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use YYYY-MM');

export const id = z.number().int().positive();
export const optionalId = id.nullable().default(null);

export const list = (max: number, itemMax = 40) => z.array(required(itemMax)).max(max, `At most ${max} items`).default([]);

const dateTime = z
	.string()
	.refine((value) => !Number.isNaN(Date.parse(value)), 'Use a valid date')
	.transform((value) => new Date(value).toISOString());

export const publishing = {
	status: z.enum(['draft', 'published']).default('draft'),
	publishedAt: z.preprocess(blankToNull, dateTime.nullable()).default(null),
	seoTitle: z.preprocess(blankToNull, text(70).nullable()).optional(),
	seoDescription: z.preprocess(blankToNull, text(160).nullable()).optional(),
};

export const orderInput = z.object({ ids: z.array(id).max(40, 'At most 40 items') });

export const projectInput = z.object({
	title: required(120),
	slug,
	subtitle: optionalText(160),
	description: required(2000),
	year: z.number().int().min(1990, 'From 1990').max(2100, 'Up to 2100').nullable().default(null),
	thumbnailId: optionalId,
	previewId: optionalId,
	categoryId: optionalId,
	tech: list(30),
	liveUrl: optionalLink,
	repoUrl: optionalLink,
	featured: z.boolean().default(false),
	galleryIds: z.array(id).max(20, 'At most 20 images').optional(),
	...publishing,
});
export type ProjectInput = z.output<typeof projectInput>;

export const experienceInput = z
	.object({
		company: required(120),
		position: required(120),
		employmentType: optionalText(60),
		location: required(120),
		startMonth: month,
		endMonth: z.preprocess((v) => (v === '' ? null : v), month.nullable()).default(null),
		description: text(5000).default(''),
		tech: list(30),
	})
	.refine((v) => !v.endMonth || v.endMonth >= v.startMonth, { path: ['endMonth'], message: 'Must not be before the start' });
export type ExperienceInput = z.output<typeof experienceInput>;

export const skillInput = z.object({ name: required(60), category: required(60), label: optionalText(60) });
export type SkillInput = z.output<typeof skillInput>;

export const profileInput = z.object({
	name: required(120),
	role: required(120),
	biography: text(5000).default(''),
	imageId: optionalId,
	email: z.email('Use a valid email').max(200),
	location: required(120),
	resumeUrl: optionalLink,
	socialLinks: z.array(z.object({ label: required(40), href: link })).max(10, 'At most 10 links').default([]),
});
export type ProfileInput = z.output<typeof profileInput>;

export const postInput = z.object({
	title: required(160),
	slug,
	excerpt: text(300).default(''),
	markdown: text(100_000).default(''),
	coverId: optionalId,
	categoryId: optionalId,
	tagIds: z.array(id).max(20, 'At most 20 tags').default([]),
	featured: z.boolean().default(false),
	...publishing,
});
export type PostInput = z.output<typeof postInput>;

export const categoryInput = z.object({ name: required(60), slug, kind: z.enum(['project', 'post']) });
export type CategoryInput = z.output<typeof categoryInput>;

export const tagInput = z.object({ name: required(60), slug });
export type TagInput = z.output<typeof tagInput>;

export const previewInput = z.object({ markdown: text(100_000) });

export const altInput = z.object({ alt: text(300).default('') });

const sectionShape = Object.fromEntries(caseStudySections.map(([key]) => [key, text(20_000).optional()])) as Record<
	SectionKey,
	z.ZodOptional<ReturnType<typeof text>>
>;

export const caseStudyInput = z.object({
	projectId: id,
	title: required(160),
	slug,
	summary: required(1000),
	coverId: optionalId,
	sections: z.strictObject(sectionShape).default({}),
	...publishing,
});
export type CaseStudyInput = z.output<typeof caseStudyInput>;
