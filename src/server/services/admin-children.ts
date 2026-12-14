import { asc, eq, inArray } from 'drizzle-orm';
import type { SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core';
import { ApiError } from '../api/errors';
import type { Db } from '../db/client';
import { guard } from './admin-errors';

type Options = {
	/** Join table, like post_tags. */
	table: SQLiteTable;
	parent: SQLiteColumn;
	child: SQLiteColumn;
	/** Set when the join table keeps the order the ids were given in. */
	sort?: SQLiteColumn;
	/** The table the child ids point to, to check they exist. */
	target: SQLiteTable & { id: SQLiteColumn };
	field: string;
	unknown: string;
};

/** A list of linked ids (post tags, project gallery) that is replaced as a whole. */
export function children(db: Db, o: Options) {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const t = o.table as any;
	const rows = (parentId: number, ids: number[]) =>
		[...new Set(ids)].map((childId, index) => ({
			[o.parent.name === 'post_id' ? 'postId' : 'projectId']: parentId,
			[o.child.name === 'tag_id' ? 'tagId' : 'mediaId']: childId,
			...(o.sort ? { sortOrder: index } : {}),
		}));

	return {
		async ids(parentId: number) {
			const order = o.sort ? [asc(o.sort), asc(o.child)] : [asc(o.child)];
			const found = await db.select({ id: o.child }).from(t).where(eq(o.parent, parentId)).orderBy(...order);
			return found.map((row) => row.id as number);
		},
		async check(ids: number[] | undefined) {
			if (!ids?.length) return;
			const found = await db.select({ id: o.target.id }).from(o.target).where(inArray(o.target.id, ids));
			if (found.length !== new Set(ids).size) throw new ApiError(422, 'invalid', 'Check the highlighted fields', { [o.field]: o.unknown });
		},
		/** Statements that replace the links, for a D1 batch with the parent update. */
		replace(parentId: number, ids: number[]) {
			const clear = db.delete(t).where(eq(o.parent, parentId));
			const list = rows(parentId, ids);
			return list.length ? ([clear, db.insert(t).values(list)] as const) : ([clear] as const);
		},
		/** Adds links to a parent created a moment ago. Removes the parent if that fails, so nothing half-saved remains. */
		async addToNew(parentId: number, ids: number[], removeParent: () => Promise<unknown>) {
			const list = rows(parentId, ids);
			if (!list.length) return;
			try {
				await guard(db.insert(t).values(list));
			} catch (error) {
				await removeParent().catch((cleanup) => console.error('Could not remove half-saved item', cleanup));
				throw error;
			}
		},
	};
}
