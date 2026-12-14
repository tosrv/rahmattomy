import { desc, eq, getTableColumns } from 'drizzle-orm';
import type { PostInput } from '../api/admin/validate';
import type { Db } from '../db/client';
import { postTags, posts, tags } from '../db/schema';
import { renderMarkdown } from '../../lib/markdown';
import { children } from './admin-children';
import { guard, notFound } from './admin-errors';

const { markdown: _markdown, html: _html, ...listColumns } = getTableColumns(posts);

/** Posts with their tags. Tags are replaced together with the post. */
export function createPostsAdmin(db: Db, stamp: <T extends { status: string; publishedAt: string | null }>(input: T) => T) {
	const postTagIds = children(db, {
		table: postTags,
		parent: postTags.postId,
		child: postTags.tagId,
		target: tags,
		field: 'tagIds',
		unknown: 'Unknown tag',
	});
	const prepare = ({ tagIds: _tagIds, ...input }: PostInput) => stamp({ ...input, html: renderMarkdown(input.markdown) });
	const withTags = async <T extends { id: number }>(row: T) => ({ ...row, tagIds: await postTagIds.ids(row.id) });

	return {
		list: () => db.select(listColumns).from(posts).orderBy(desc(posts.updatedAt), desc(posts.id)),
		async get(id: number) {
			const [row] = await db.select().from(posts).where(eq(posts.id, id));
			if (!row) throw notFound();
			return withTags(row);
		},
		async create(input: PostInput) {
			await postTagIds.check(input.tagIds);
			const [row] = await guard(db.insert(posts).values(prepare(input)).returning());
			await postTagIds.addToNew(row.id, input.tagIds, () => db.delete(posts).where(eq(posts.id, row.id)));
			return withTags(row);
		},
		async update(id: number, input: PostInput) {
			const [exists] = await db.select({ id: posts.id }).from(posts).where(eq(posts.id, id));
			if (!exists) throw notFound();
			await postTagIds.check(input.tagIds);
			const update = db.update(posts).set(prepare(input)).where(eq(posts.id, id)).returning();
			const [[row]] = await guard<[{ id: number }[], ...unknown[]]>(db.batch([update, ...postTagIds.replace(id, input.tagIds)]));
			return withTags(row as typeof posts.$inferSelect);
		},
		async remove(id: number) {
			const rows = await guard(db.delete(posts).where(eq(posts.id, id)).returning({ id: posts.id }), 'delete');
			if (rows.length === 0) throw notFound();
		},
		async reorder() {},
	};
}
