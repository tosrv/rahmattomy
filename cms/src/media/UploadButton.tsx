import { useId, useState } from 'react';
import { uploadImage, type MediaItem } from './upload';

/** Picks one or more images and uploads them one by one. */
export function UploadButton({ onUploaded, multiple = true }: { onUploaded: (item: MediaItem) => void; multiple?: boolean }) {
	const id = useId();
	const [busy, setBusy] = useState('');
	const [error, setError] = useState('');

	const upload = async (files: FileList | null) => {
		if (!files?.length) return;
		setError('');
		const list = [...files];
		for (const [i, file] of list.entries()) {
			setBusy(`Uploading ${i + 1} of ${list.length}…`);
			try {
				onUploaded(await uploadImage(file));
			} catch (e) {
				setError(`${file.name}: ${(e as Error).message}`);
			}
		}
		setBusy('');
	};

	return (
		<div className="space-y-1">
			<label htmlFor={id} className="inline-block cursor-pointer rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm font-medium hover:border-neutral-900 focus-within:ring-2">
				Upload images
				<input
					id={id}
					type="file"
					accept="image/jpeg,image/png,image/webp,image/gif"
					multiple={multiple}
					className="sr-only"
					disabled={Boolean(busy)}
					onChange={(e) => {
						void upload(e.target.files);
						e.target.value = '';
					}}
				/>
			</label>
			<p className="text-xs text-neutral-500" role="status">
				{busy || 'JPEG, PNG, WebP or GIF, up to 5 MB. Large photos are shrunk first.'}
			</p>
			{error && <p className="text-sm text-red-700" role="alert">{error}</p>}
		</div>
	);
}
