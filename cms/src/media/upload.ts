import { api } from '../api';
import { prepareImage } from './resize';

export type MediaItem = { id: number; path: string; filename: string; alt: string; width: number | null; height: number | null; size: number; mimeType: string };

export const MAX_UPLOAD = 5 * 1024 * 1024;

/** Shrinks the image in the browser when useful, then uploads it. */
export async function uploadImage(original: File, alt = ''): Promise<MediaItem> {
	const file = await prepareImage(original);
	if (file.size > MAX_UPLOAD) throw new Error(`${original.name} is over 5 MB even after shrinking.`);
	const form = new FormData();
	form.set('file', file);
	form.set('alt', alt);
	return api<MediaItem>('POST', '/media', form);
}
