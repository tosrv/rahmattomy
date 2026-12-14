import { asc, eq } from 'drizzle-orm';
import type { SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core';
import type { Db } from '../db/client';
import * as schema from '../db/schema';
import { renderMarkdown } from '../../lib/markdown';
import type { CaseStudyInput, CategoryInput, ExperienceInput, ProfileInput, SkillInput, TagInput } from '../api/admin/validate';
import { createPostsAdmin } from './admin-posts';
import { createProjectsAdmin } from './admin-projects';
import { getStats } from './admin-stats';
import { guard, notFound } from './admin-errors';

type Table = SQLiteTable & { id: SQLiteColumn; sortOrder?: SQLiteColumn };
type Row = Record<string, unknown> & { id: number };

/**
 * Create, read, update, delete and reorder for one table.
 * `prepare` turns validated input into column values (renders Markdown, stamps dates).
 */
export function crud<Input extends object>(
	db: Db,
	table: Table,
	prepare: (input: Input) => object = (input) => input,
	present: (row: Row) => Row = (row) => row,
) {
	// Drizzle's generics cannot follow a table chosen at runtime.
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const t = table as any;
	const orderBy = table.sortOrder ? [asc(table.sortOrder), asc(table.id)] : [asc(table.id)];

	return {
		list: async () => ((await db.select().from(t).orderBy(...orderBy)) as Row[]).map(present),
		async get(id: number) {
			const [row] = (await db.select().from(t).where(eq(table.id, id))) as Row[];
			if (!row) throw notFound();
			return present(row);
		},
		async create(input: Input) {
			const [row] = await guard(db.insert(t).values(prepare(input)).returning() as Promise<Row[]>);
			return present(row);
		},
		async update(id: number, input: Input) {
			const [row] = await guard(db.update(t).set(prepare(input)).where(eq(table.id, id)).returning() as Promise<Row[]>);
			if (!row) throw notFound();
			return present(row);
		},
		async remove(id: number) {
			const rows = await guard(db.delete(t).where(eq(table.id, id)).returning({ id: table.id }), 'delete');
			if (rows.length === 0) throw notFound();
		},
		async reorder(ids: number[]) {
			if (!table.sortOrder || ids.length === 0) return;
			const [first, ...rest] = ids.map((id, index) => db.update(t).set({ sortOrder: index }).where(eq(table.id, id)));
			await db.batch([first, ...rest]);
		},
	};
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Crud = ReturnType<typeof crud<any>>;

/** Published content without a date goes live now. A draft keeps its date for when it is published again. */
export const stampPublished =
	(now: () => Date) =>
	<T extends { status: string; publishedAt: string | null }>(input: T): T =>
		input.status === 'published' && !input.publishedAt ? { ...input, publishedAt: now().toISOString() } : input;

export function createAdmin(db: Db, now: () => Date) {
	const stamp = stampPublished(now);
	return {
		projects: createProjectsAdmin(db, stamp),
		experience: crud<ExperienceInput>(db, schema.experiences, (input) => ({
			...input,
			descriptionHtml: renderMarkdown(input.description),
		})),
		skills: crud<SkillInput>(db, schema.skills),
		posts: createPostsAdmin(db, stamp),
		caseStudies: crud<CaseStudyInput>(
			db,
			schema.caseStudies,
			({ sections, ...input }) =>
				stamp({
					...input,
					sections: Object.fromEntries(
						Object.entries(sections)
							.filter(([, markdown]) => markdown?.trim())
							.map(([key, markdown]) => [key, { markdown: markdown!, html: renderMarkdown(markdown!) }]),
					),
				}),
			// The CMS edits the Markdown; the rendered HTML stays on the server.
			({ sections, ...row }) => ({
				...row,
				sections: Object.fromEntries(Object.entries(sections as Record<string, { markdown: string }>).map(([key, value]) => [key, value.markdown])),
			}) as Row,
		),
		categories: crud<CategoryInput>(db, schema.categories),
		tags: crud<TagInput>(db, schema.tags),
		stats: () => getStats(db, now()),
		profile: {
			async get() {
				const [row] = await db.select().from(schema.profile).where(eq(schema.profile.id, 1));
				if (!row) throw notFound();
				return row;
			},
			async save(input: ProfileInput) {
				const values = { ...input, biographyHtml: renderMarkdown(input.biography) };
				const [row] = await guard(
					db
						.insert(schema.profile)
						.values({ id: 1, ...values })
						.onConflictDoUpdate({ target: schema.profile.id, set: values })
						.returning(),
				);
				return row;
			},
		},
	};
}
