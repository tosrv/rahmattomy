export const MAX_SIDE = 2000;
/** Files above this size are re-encoded even when small enough in pixels. */
const REENCODE_OVER = 1.5 * 1024 * 1024;

export type ResizePlan = { resize: false } | { resize: true; width: number; height: number };

/** Decides whether the browser should shrink an image before upload. GIFs keep their animation. */
export function planResize(type: string, size: number, width: number, height: number): ResizePlan {
	if (!['image/jpeg', 'image/png', 'image/webp'].includes(type)) return { resize: false };
	const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
	if (scale === 1 && size <= REENCODE_OVER) return { resize: false };
	return { resize: true, width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Shrinks and re-encodes to WebP when the plan says so. Falls back to the original file. */
export async function prepareImage(file: File): Promise<File> {
	if (typeof createImageBitmap !== 'function') return file;
	let bitmap: ImageBitmap;
	try {
		bitmap = await createImageBitmap(file);
	} catch {
		return file; // The server decides whether the file is an image.
	}
	const originalWidth = bitmap.width;
	const plan = planResize(file.type, file.size, bitmap.width, bitmap.height);
	if (!plan.resize) {
		bitmap.close();
		return file;
	}
	const canvas = document.createElement('canvas');
	canvas.width = plan.width;
	canvas.height = plan.height;
	canvas.getContext('2d')!.drawImage(bitmap, 0, 0, plan.width, plan.height);
	bitmap.close();
	const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));
	// Some browsers cannot encode WebP and return PNG instead; keep the original then.
	if (!blob || blob.type !== 'image/webp' || (blob.size >= file.size && plan.width === originalWidth)) return file;
	return new File([blob], file.name.replace(/\.[^.]*$/, '') + '.webp', { type: 'image/webp' });
}
