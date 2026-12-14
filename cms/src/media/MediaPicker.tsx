import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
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
	const [open, setOpen] = useState(false);
	const pick = (item: MediaItem) => {
		onPick(item);
		setOpen(false);
	};
	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button type="button" variant="outline" size="sm">
					{label}
				</Button>
			</DialogTrigger>
			<DialogContent className="sm:max-w-3xl">
				<DialogHeader>
					<DialogTitle>Choose an image</DialogTitle>
					<DialogDescription>Pick one from the library, or upload a new one.</DialogDescription>
				</DialogHeader>
				<UploadButton
					multiple={false}
					onUploaded={(item) => {
						onAdd(item);
						pick(item);
					}}
				/>
				{media.length === 0 ? (
					<p className="text-sm text-muted-foreground">No images yet.</p>
				) : (
					<ul className="grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-4">
						{media.map((item) => (
							<li key={item.id}>
								<button
									type="button"
									className="block w-full rounded-md border p-1 text-left outline-none hover:border-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
									onClick={() => pick(item)}
								>
									<img src={item.path} alt="" loading="lazy" className="aspect-video w-full rounded bg-muted object-cover" />
									<span className="mt-1 block truncate text-xs">{item.alt || item.filename}</span>
								</button>
							</li>
						))}
					</ul>
				)}
			</DialogContent>
		</Dialog>
	);
}

export const Thumb = ({ item }: { item?: MediaItem }) =>
	item ? <img src={item.path} alt={item.alt} className="h-16 w-28 rounded-md border bg-muted object-cover" /> : null;
