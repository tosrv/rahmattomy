import { useEffect, useState } from 'react';
import { api } from '../api';
import { UploadButton } from '../media/UploadButton';
import type { MediaItem } from '../media/upload';

const kb = (size: number) => (size > 1024 * 1024 ? `${(size / 1024 / 1024).toFixed(1)} MB` : `${Math.round(size / 1024)} KB`);

function MediaCard({ item, onChange, onRemove }: { item: MediaItem; onChange: (item: MediaItem) => void; onRemove: () => void }) {
	const [alt, setAlt] = useState(item.alt);
	const [note, setNote] = useState('');
	const [error, setError] = useState('');

	const save = async () => {
		setError('');
		try {
			onChange(await api<MediaItem>('PUT', `/media/${item.id}`, { alt }));
			setNote('Saved.');
		} catch (e) {
			setError((e as Error).message);
		}
	};
	const remove = async () => {
		if (!window.confirm(`Delete ${item.filename}? This cannot be undone.`)) return;
		setError('');
		try {
			await api('DELETE', `/media/${item.id}`);
			onRemove();
		} catch (e) {
			setError((e as Error).message);
		}
	};

	return (
		<li className="space-y-2 rounded-lg border border-neutral-200 bg-white p-3">
			<a href={item.path} target="_blank" rel="noreferrer">
				<img src={item.path} alt={item.alt} loading="lazy" className="aspect-video w-full rounded bg-neutral-100 object-cover" />
			</a>
			<p className="truncate text-xs text-neutral-600" title={item.filename}>
				{item.filename} · {item.width && item.height ? `${item.width}×${item.height} · ` : ''}
				{kb(item.size)}
			</p>
			<label className="block text-xs font-medium" htmlFor={`alt-${item.id}`}>
				Alt text
			</label>
			<textarea id={`alt-${item.id}`} rows={2} className="w-full rounded-md border border-neutral-300 px-2 py-1 text-sm" value={alt} onChange={(e) => (setAlt(e.target.value), setNote(''))} />
			<div className="flex items-center gap-3 text-sm">
				<button type="button" className="font-medium underline" onClick={save} disabled={alt === item.alt}>
					Save alt
				</button>
				<button type="button" className="text-xs text-neutral-600 underline" onClick={() => void navigator.clipboard?.writeText(item.path)}>
					Copy path
				</button>
				<span className="text-green-800" role="status">{note}</span>
				<button type="button" className="ml-auto text-red-700" onClick={remove}>
					Delete
				</button>
			</div>
			{error && <p className="text-sm text-red-700" role="alert">{error}</p>}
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
			<div className="flex flex-wrap items-start justify-between gap-4">
				<div>
					<h1 className="text-2xl font-bold">Media</h1>
					<p className="text-sm text-neutral-600">Images in use cannot be deleted. Use "Copy path" to put an image in Markdown: ![alt text](path)</p>
				</div>
				<UploadButton onUploaded={(item) => setItems((list) => [item, ...(list ?? [])])} />
			</div>
			{message && <p className="rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">{message}</p>}
			{!items && !message && <p className="text-sm text-neutral-500">Loading…</p>}
			{items?.length === 0 && <p className="text-sm text-neutral-500">No images yet.</p>}
			{items && items.length > 0 && (
				<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
