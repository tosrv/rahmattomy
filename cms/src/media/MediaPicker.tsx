import { useRef } from 'react';
import { UploadButton } from './UploadButton';
import type { MediaItem } from './upload';

type Props = {
	label: string;
	media: MediaItem[];
	onAdd: (item: MediaItem) => void;
	onPick: (item: MediaItem) => void;
};

/** A dialog that lists the library as thumbnails and can upload in place. */
export function MediaPicker({ label, media, onAdd, onPick }: Props) {
	const dialog = useRef<HTMLDialogElement>(null);
	return (
		<>
			<button type="button" className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm hover:border-neutral-900" onClick={() => dialog.current?.showModal()}>
				{label}
			</button>
			<dialog ref={dialog} className="m-auto w-[min(56rem,95vw)] rounded-lg p-0 backdrop:bg-black/40" aria-label={label}>
				<div className="flex items-center justify-between border-b border-neutral-200 p-4">
					<h2 className="font-semibold">Choose an image</h2>
					<button type="button" className="text-sm underline" onClick={() => dialog.current?.close()}>
						Close
					</button>
				</div>
				<div className="space-y-4 p-4">
					<UploadButton
						multiple={false}
						onUploaded={(item) => {
							onAdd(item);
							onPick(item);
							dialog.current?.close();
						}}
					/>
					{media.length === 0 ? (
						<p className="text-sm text-neutral-500">No images yet.</p>
					) : (
						<ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
							{media.map((item) => (
								<li key={item.id}>
									<button
										type="button"
										className="block w-full rounded-md border border-neutral-200 p-1 text-left hover:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900"
										onClick={() => {
											onPick(item);
											dialog.current?.close();
										}}
									>
										<img src={item.path} alt="" loading="lazy" className="aspect-video w-full rounded bg-neutral-100 object-cover" />
										<span className="mt-1 block truncate text-xs">{item.alt || item.filename}</span>
									</button>
								</li>
							))}
						</ul>
					)}
				</div>
			</dialog>
		</>
	);
}

export const Thumb = ({ item }: { item?: MediaItem }) =>
	item ? <img src={item.path} alt={item.alt} className="h-16 w-28 rounded border border-neutral-200 bg-neutral-100 object-cover" /> : null;
