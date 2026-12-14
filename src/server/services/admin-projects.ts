import { eq } from 'drizzle-orm';
import type { ProjectInput } from '../api/admin/validate';
import type { Db } from '../db/client';
import { media, projectImages, projects } from '../db/schema';
import { crud } from './admin';
import { children } from './admin-children';
import { guard, notFound } from './admin-errors';

/** Projects with their gallery. Leaving `galleryIds` out of an update keeps the gallery. */
export function createProjectsAdmin(db: Db, prepare: (input: Omit<ProjectInput, 'galleryIds'>) => object) {
	const base = crud<ProjectInput>(db, projects);
	const gallery = children(db, {
		table: projectImages,
		parent: projectImages.projectId,
		child: projectImages.mediaId,
		sort: projectImages.sortOrder,
		target: media,
		field: 'galleryIds',
		unknown: 'Unknown image',
	});
	const withGallery = async <T extends { id: number }>(row: T) => ({ ...row, galleryIds: await gallery.ids(row.id) });

	return {
		...base,
		get: async (id: number) => withGallery(await base.get(id)),
		async create({ galleryIds = [], ...input }: ProjectInput) {
			await gallery.check(galleryIds);
			const [row] = await guard(db.insert(projects).values(prepare(input) as typeof projects.$inferInsert).returning());
			await gallery.addToNew(row.id, galleryIds, () => db.delete(projects).where(eq(projects.id, row.id)));
			return withGallery(row);
		},
		async update(id: number, { galleryIds, ...input }: ProjectInput) {
			await gallery.check(galleryIds);
			const update = db.update(projects).set(prepare(input)).where(eq(projects.id, id)).returning();
			const [[row]] = await guard<[{ id: number }[], ...unknown[]]>(
				galleryIds ? db.batch([update, ...gallery.replace(id, galleryIds)]) : db.batch([update]),
			);
			if (!row) throw notFound();
			return withGallery(row as typeof projects.$inferSelect);
		},
	};
}
