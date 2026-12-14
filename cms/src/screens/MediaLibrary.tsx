import { Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmButton } from '@/components/ConfirmButton';
import { ErrorAlert, LoadingRows, PageHeader } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api } from '../api';
import { UploadButton } from '../media/UploadButton';
import type { MediaItem } from '../media/upload';

const kb = (size: number) => (size > 1024 * 1024 ? `${(size / 1024 / 1024).toFixed(1)} MB` : `${Math.round(size / 1024)} KB`);

function MediaCard({ item, onChange, onRemove }: { item: MediaItem; onChange: (item: MediaItem) => void; onRemove: () => void }) {
	const [alt, setAlt] = useState(item.alt);
	const [error, setError] = useState('');

	const save = async () => {
		setError('');
		try {
			onChange(await api<MediaItem>('PUT', `/media/${item.id}`, { alt }));
			toast.success('Alt text saved.');
		} catch (e) {
			setError((e as Error).message);
		}
	};
	const remove = async () => {
		setError('');
		try {
			await api('DELETE', `/media/${item.id}`);
			onRemove();
			toast.success('Image deleted.');
		} catch (e) {
			setError((e as Error).message);
		}
	};

	return (
		<li>
			<Card className="h-full gap-3 overflow-hidden pt-0">
				<a href={item.path} target="_blank" rel="noreferrer">
					<img src={item.path} alt={item.alt} loading="lazy" className="aspect-video w-full bg-muted object-cover" />
				</a>
				<CardContent className="grid gap-2">
					<p className="truncate text-xs text-muted-foreground" title={item.filename}>
						{item.filename} · {item.width && item.height ? `${item.width}×${item.height} · ` : ''}
						{kb(item.size)}
					</p>
					<Label htmlFor={`alt-${item.id}`}>Alt text</Label>
					<Textarea id={`alt-${item.id}`} rows={2} value={alt} onChange={(e) => setAlt(e.target.value)} />
					{error && (
						<p className="text-sm text-destructive" role="alert">
							{error}
						</p>
					)}
				</CardContent>
				<CardFooter className="mt-auto flex-wrap gap-2">
					<Button type="button" size="sm" onClick={save} disabled={alt === item.alt}>
						Save alt
					</Button>
					<Button
						type="button"
						size="sm"
						variant="ghost"
						onClick={() => void navigator.clipboard?.writeText(item.path).then(() => toast.success('Path copied.'))}
					>
						<Copy />
						Copy path
					</Button>
					<div className="ml-auto">
						<ConfirmButton size="sm" label="Delete" title={`Delete ${item.filename}?`} description="This cannot be undone. Images in use cannot be deleted." onConfirm={remove} />
					</div>
				</CardFooter>
			</Card>
		</li>
	);
}

export function MediaLibrary() {
	const [items, setItems] = useState<MediaItem[] | null>(null);
	const [message, setMessage] = useState('');
	useEffect(() => {
		api<MediaItem[]>('GET', '/media')
			.then(setItems)
			.catch((e: Error) => setMessage(e.message));
	}, []);

	return (
		<div className="space-y-6">
			<PageHeader
				title="Media"
				description="Images in use cannot be deleted. Use Copy path to put an image in Markdown: ![alt text](path)"
				actions={<UploadButton onUploaded={(item) => setItems((list) => [item, ...(list ?? [])])} />}
			/>
			{message && <ErrorAlert message={message} />}
			{!items && !message && <LoadingRows />}
			{items?.length === 0 && (
				<Card>
					<CardContent className="py-10 text-center text-sm text-muted-foreground">No images yet.</CardContent>
				</Card>
			)}
			{items && items.length > 0 && (
				<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
					{items.map((item) => (
						<MediaCard
							key={item.id}
							item={item}
							onChange={(next) => setItems((list) => list!.map((m) => (m.id === next.id ? next : m)))}
							onRemove={() => setItems((list) => list!.filter((m) => m.id !== item.id))}
						/>
					))}
				</ul>
			)}
		</div>
	);
}
