import { and, desc, eq, not, sql } from 'drizzle-orm';
import { ApiError } from '../api/errors';
import type { Db } from '../db/client';
import { media } from '../db/schema';
import { sniffImage } from '../media/sniff';
import { guard, notFound } from './admin-errors';

export const MAX_UPLOAD = 5 * 1024 * 1024;

const cleanName = (name: string) =>
	name
		.split(/[\\/]/)
		.at(-1)!
		.replace(/[\u0000-\u001f\u007f]/g, '')
		.trim()
		.slice(0, 200) || 'image';

/** Uploads to R2, alt text and safe deletion for the media library. */
export function createMediaAdmin(db: Db, bucket: R2Bucket) {
	/** True when Markdown anywhere mentions the path. Checked inside the delete itself, so a save in between cannot slip through. */
	const usedInText = (path: string) => sql`(
		EXISTS (SELECT 1 FROM posts WHERE instr(markdown, ${path}) > 0)
		OR EXISTS (SELECT 1 FROM case_studies WHERE instr(sections, ${path}) > 0)
		OR EXISTS (SELECT 1 FROM experiences WHERE instr(description, ${path}) > 0)
		OR EXISTS (SELECT 1 FROM profile WHERE instr(biography, ${path}) > 0))`;

	return {
		list: () => db.select().from(media).orderBy(desc(media.id)),

		async upload(file: File, alt: string) {
			if (file.size > MAX_UPLOAD) throw new ApiError(413, 'too_large', 'Images can be up to 5 MB');
			const bytes = new Uint8Array(await file.arrayBuffer());
			const info = sniffImage(bytes);
			if (!info) throw new ApiError(422, 'invalid', 'Check the highlighted fields', { file: 'Use a JPEG, PNG, WebP or GIF image' });

			const key = `${crypto.randomUUID().replaceAll('-', '')}.${info.ext}`;
			await bucket.put(key, bytes, { httpMetadata: { contentType: info.mimeType } });
			try {
				const [row] = await db
					.insert(media)
					.values({ path: `/media/${key}`, filename: cleanName(file.name), mimeType: info.mimeType, size: bytes.length, width: info.width, height: info.height, alt })
					.returning();
				return row;
			} catch (error) {
				await bucket.delete(key);
				throw error;
			}
		},

		async updateAlt(id: number, alt: string) {
			const [row] = await db.update(media).set({ alt }).where(eq(media.id, id)).returning();
			if (!row) throw notFound();
			return row;
		},

		async remove(id: number) {
			const [row] = await db.select().from(media).where(eq(media.id, id));
			if (!row) throw notFound();
			const deleted = await guard(
				db.delete(media).where(and(eq(media.id, id), not(usedInText(row.path)))).returning({ id: media.id }),
				'delete',
			);
			if (deleted.length === 0) throw new ApiError(409, 'in_use', 'This image is used inside a post, case study, experience or profile text');
			if (row.path.startsWith('/media/')) await bucket.delete(row.path.slice('/media/'.length));
		},
	};
}
