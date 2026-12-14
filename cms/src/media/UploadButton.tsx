import { Upload } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { uploadImage, type MediaItem } from './upload';

/** Picks one or more images and uploads them one by one. */
export function UploadButton({ onUploaded, multiple = true }: { onUploaded: (item: MediaItem) => void; multiple?: boolean }) {
	const id = useId();
	const input = useRef<HTMLInputElement>(null);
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
		<div className="grid gap-1">
			<div>
				<Button type="button" variant="outline" disabled={Boolean(busy)} onClick={() => input.current?.click()}>
					<Upload />
					Upload images
				</Button>
				<input
					ref={input}
					id={id}
					aria-label="Upload images"
					type="file"
					accept="image/jpeg,image/png,image/webp,image/gif"
					multiple={multiple}
					className="sr-only"
					tabIndex={-1}
					onChange={(e) => {
						void upload(e.target.files);
						e.target.value = '';
					}}
				/>
			</div>
			<p className="text-xs text-muted-foreground" role="status">
				{busy || 'JPEG, PNG, WebP or GIF, up to 5 MB. Large photos are shrunk first.'}
			</p>
			{error && (
				<p className="text-sm text-destructive" role="alert">
					{error}
				</p>
			)}
		</div>
	);
}
