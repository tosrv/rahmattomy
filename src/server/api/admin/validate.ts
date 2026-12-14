import type { Context } from 'hono';
import { z } from 'zod';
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
	seoTitle: optionalText(70).optional(),
	seoDescription: optionalText(160).optional(),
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
	...publishing,
});
export type ProjectInput = z.output<typeof projectInput>;
