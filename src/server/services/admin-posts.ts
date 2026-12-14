import { desc, eq, getTableColumns, inArray } from 'drizzle-orm';
import type { PostInput } from '../api/admin/validate';
import { ApiError } from '../api/errors';
import type { Db } from '../db/client';
import { postTags, posts, tags } from '../db/schema';
import { renderMarkdown } from '../../lib/markdown';
import { guard, notFound } from './admin-errors';

const { markdown: _markdown, html: _html, ...listColumns } = getTableColumns(posts);

/** Posts with their tags. Tags are replaced together with the post in one batch. */
export function createPostsAdmin(db: Db, stamp: <T extends { status: string; publishedAt: string | null }>(input: T) => T) {
	const tagIdsOf = async (postId: number) =>
		(await db.select({ id: postTags.tagId }).from(postTags).where(eq(postTags.postId, postId)).orderBy(postTags.tagId)).map(
			(row) => row.id,
		);

	async function checkTags(ids: number[]) {
		if (ids.length === 0) return;
		const found = await db.select({ id: tags.id }).from(tags).where(inArray(tags.id, ids));
		if (found.length !== new Set(ids).size) throw new ApiError(422, 'invalid', 'Check the highlighted fields', { tagIds: 'Unknown tag' });
	}

	const prepare = ({ tagIds: _tagIds, ...input }: PostInput) => stamp({ ...input, html: renderMarkdown(input.markdown) });
	const tagRows = (postId: number, ids: number[]) => [...new Set(ids)].map((tagId) => ({ postId, tagId }));

	return {
		list: () => db.select(listColumns).from(posts).orderBy(desc(posts.updatedAt), desc(posts.id)),
		async get(id: number) {
			const [row] = await db.select().from(posts).where(eq(posts.id, id));
			if (!row) throw notFound();
			return { ...(row as typeof posts.$inferSelect), tagIds: await tagIdsOf(id) };
		},
		async create(input: PostInput) {
			await checkTags(input.tagIds);
			const [row] = await guard(db.insert(posts).values(prepare(input)).returning());
			if (input.tagIds.length) await db.insert(postTags).values(tagRows(row.id, input.tagIds));
			return { ...row, tagIds: await tagIdsOf(row.id) };
		},
		async update(id: number, input: PostInput) {
			const [exists] = await db.select({ id: posts.id }).from(posts).where(eq(posts.id, id));
			if (!exists) throw notFound();
			await checkTags(input.tagIds);
			const update = db.update(posts).set(prepare(input)).where(eq(posts.id, id)).returning();
			const clear = db.delete(postTags).where(eq(postTags.postId, id));
			const rows = tagRows(id, input.tagIds);
			const [[row]] = await guard<[{ id: number }[], ...unknown[]]>(
				rows.length ? db.batch([update, clear, db.insert(postTags).values(rows)]) : db.batch([update, clear]),
			);
			if (!row) throw notFound();
			return { ...(row as typeof posts.$inferSelect), tagIds: await tagIdsOf(id) };
		},
		async remove(id: number) {
			const rows = await guard(db.delete(posts).where(eq(posts.id, id)).returning({ id: posts.id }), 'delete');
			if (rows.length === 0) throw notFound();
		},
		async reorder() {},
	};
}
