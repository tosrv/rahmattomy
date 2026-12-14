import { useState, type ReactNode } from 'react';
import { api } from '../api';
import { MediaPicker, Thumb } from '../media/MediaPicker';
import type { MediaItem } from '../media/upload';
import { fromLocalInput, publishState, toLocalInput } from './convert';
import type { FieldDef, Values } from './fields';

export type Lookups = {
	media: MediaItem[];
	categories: { id: number; name: string; kind: string }[];
	tags: { id: number; name: string }[];
};

type Props = {
	field: FieldDef;
	values: Values;
	set: (patch: Values) => void;
	error?: string;
	lookups: Lookups;
	addMedia?: (item: MediaItem) => void;
	onSlugEdited?: () => void;
};

const input =
	'w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900';

function Wrapper({ field, error, children }: { field: FieldDef; error?: string; children: ReactNode }) {
	const id = `field-${field.name}`;
	return (
		<div className="space-y-1">
			<label htmlFor={id} className="block text-sm font-medium">
				{field.label}
				{field.required && <span className="text-red-700"> *</span>}
			</label>
			{children}
			{field.hint && <p className="text-xs text-neutral-500">{field.hint}</p>}
			{error && (
				<p id={`${id}-error`} className="text-sm text-red-700" role="alert">
					{error}
				</p>
			)}
		</div>
	);
}

export function Field({ field, values, set, error, lookups, addMedia = () => {}, onSlugEdited }: Props) {
	const id = `field-${field.name}`;
	const value = values[field.name];
	const a11y = { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${id}-error` : undefined };
	const text = (v: unknown) => String(v ?? '');

	switch (field.kind) {
		case 'text':
		case 'email':
		case 'url':
		case 'slug':
		case 'number':
		case 'month':
		case 'list':
			return (
				<Wrapper field={field} error={error}>
					<input
						{...a11y}
						className={input}
						type={field.kind === 'number' ? 'number' : field.kind === 'month' ? 'month' : field.kind === 'email' ? 'email' : 'text'}
						value={text(value)}
						maxLength={'max' in field ? field.max : undefined}
						placeholder={field.kind === 'list' ? 'Comma separated' : undefined}
						onChange={(e) => {
							if (field.kind === 'slug') onSlugEdited?.();
							set({ [field.name]: e.target.value });
						}}
					/>
				</Wrapper>
			);
		case 'textarea':
			return (
				<Wrapper field={field} error={error}>
					<textarea {...a11y} className={input} rows={field.rows ?? 3} value={text(value)} onChange={(e) => set({ [field.name]: e.target.value })} />
				</Wrapper>
			);
		case 'markdown':
			return (
				<Wrapper field={field} error={error}>
					<MarkdownInput a11y={a11y} value={text(value)} onChange={(v) => set({ [field.name]: v })} />
				</Wrapper>
			);
		case 'checkbox':
			return (
				<label className="flex items-center gap-2 text-sm">
					<input type="checkbox" checked={Boolean(value)} onChange={(e) => set({ [field.name]: e.target.checked })} />
					{field.label}
				</label>
			);
		case 'select':
			return (
				<Wrapper field={field} error={error}>
					<select {...a11y} className={input} value={text(value)} onChange={(e) => set({ [field.name]: e.target.value })}>
						{field.options.map((o) => (
							<option key={o.value} value={o.value}>
								{o.label}
							</option>
						))}
					</select>
				</Wrapper>
			);
		case 'media': {
			const selected = lookups.media.find((m) => m.id === value);
			return (
				<fieldset className="space-y-2">
					<legend className="text-sm font-medium">{field.label}</legend>
					<div className="flex items-center gap-3">
						<Thumb item={selected} />
						{value != null && !selected && <span className="text-sm text-neutral-500">Image #{String(value)}</span>}
						<MediaPicker label={value == null ? 'Choose image' : 'Change'} media={lookups.media} onAdd={addMedia} onPick={(item) => set({ [field.name]: item.id })} />
						{value != null && (
							<button type="button" className="text-sm text-red-700" onClick={() => set({ [field.name]: null })}>
								Remove
							</button>
						)}
					</div>
					{error && <p className="text-sm text-red-700" role="alert">{error}</p>}
				</fieldset>
			);
		}
		case 'gallery': {
			const ids = (value as number[]) ?? [];
			const move = (i: number, by: number) => {
				const next = [...ids];
				[next[i], next[i + by]] = [next[i + by], next[i]];
				set({ [field.name]: next });
			};
			return (
				<fieldset className="space-y-2">
					<legend className="text-sm font-medium">{field.label}</legend>
					{ids.length === 0 && <p className="text-sm text-neutral-500">No images in the gallery.</p>}
					<ol className="space-y-2">
						{ids.map((id, i) => {
							const item = lookups.media.find((m) => m.id === id);
							const name = item?.alt || item?.filename || `image ${i + 1}`;
							return (
								<li key={id} className="flex items-center gap-3">
									<Thumb item={item} />
									<span className="flex-1 truncate text-sm">{name}</span>
									<button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="px-2 disabled:opacity-30" aria-label={`Move ${name} up`}>↑</button>
									<button type="button" disabled={i === ids.length - 1} onClick={() => move(i, 1)} className="px-2 disabled:opacity-30" aria-label={`Move ${name} down`}>↓</button>
									<button type="button" className="text-sm text-red-700" onClick={() => set({ [field.name]: ids.filter((x) => x !== id) })}>
										Remove
									</button>
								</li>
							);
						})}
					</ol>
					<MediaPicker label="Add image" media={lookups.media} onAdd={addMedia} onPick={(item) => !ids.includes(item.id) && set({ [field.name]: [...ids, item.id] })} />
					{error && <p className="text-sm text-red-700" role="alert">{error}</p>}
				</fieldset>
			);
		}
		case 'category': {
			const options = lookups.categories.filter((c) => c.kind === field.categoryKind).map((c) => ({ id: c.id, label: c.name }));
			return (
				<Wrapper field={field} error={error}>
					<select
						{...a11y}
						className={input}
						value={value == null ? '' : String(value)}
						onChange={(e) => set({ [field.name]: e.target.value ? Number(e.target.value) : null })}
					>
						<option value="">None</option>
						{options.map((o) => (
							<option key={o.id} value={o.id}>
								{o.label}
							</option>
						))}
					</select>
				</Wrapper>
			);
		}
		case 'tags': {
			const selected = new Set((value as number[]) ?? []);
			return (
				<fieldset className="space-y-1">
					<legend className="text-sm font-medium">{field.label}</legend>
					{lookups.tags.length === 0 && <p className="text-sm text-neutral-500">No tags yet. Add them under Taxonomy.</p>}
					<div className="flex flex-wrap gap-3">
						{lookups.tags.map((tag) => (
							<label key={tag.id} className="flex items-center gap-1 text-sm">
								<input
									type="checkbox"
									checked={selected.has(tag.id)}
									onChange={(e) => {
										const next = new Set(selected);
										if (e.target.checked) next.add(tag.id);
										else next.delete(tag.id);
										set({ [field.name]: [...next] });
									}}
								/>
								{tag.name}
							</label>
						))}
					</div>
					{error && <p className="text-sm text-red-700" role="alert">{error}</p>}
				</fieldset>
			);
		}
		case 'links':
			return <LinksInput field={field} value={(value as { label: string; href: string }[]) ?? []} set={set} error={error} />;
		case 'publish':
			return <PublishInput values={values} set={set} error={error} />;
	}
}

function MarkdownInput({ a11y, value, onChange }: { a11y: object; value: string; onChange: (v: string) => void }) {
	const [preview, setPreview] = useState<string | null>(null);
	const [error, setError] = useState('');
	const showPreview = async () => {
		setError('');
		try {
			setPreview((await api<{ html: string }>('POST', '/preview', { markdown: value })).html);
		} catch (e) {
			setError((e as Error).message);
		}
	};
	return (
		<div className="space-y-2">
			<div className="flex gap-2 text-sm">
				<button type="button" className={preview === null ? 'font-semibold underline' : 'underline-offset-2 hover:underline'} onClick={() => setPreview(null)}>
					Write
				</button>
				<button type="button" className={preview !== null ? 'font-semibold underline' : 'underline-offset-2 hover:underline'} onClick={showPreview}>
					Preview
				</button>
			</div>
			{preview === null ? (
				<textarea {...a11y} className={`${input} font-mono`} rows={12} value={value} onChange={(e) => onChange(e.target.value)} />
			) : (
				// The server renders Markdown with raw HTML disabled.
				<div className="prose max-w-none rounded-md border border-neutral-200 p-3" dangerouslySetInnerHTML={{ __html: preview }} />
			)}
			{error && <p className="text-sm text-red-700">{error}</p>}
		</div>
	);
}

function LinksInput({ field, value, set, error }: { field: FieldDef; value: { label: string; href: string }[]; set: Props['set']; error?: string }) {
	const update = (next: { label: string; href: string }[]) => set({ [field.name]: next });
	return (
		<fieldset className="space-y-2">
			<legend className="text-sm font-medium">{field.label}</legend>
			{value.map((link, i) => (
				<div key={i} className="flex gap-2">
					<input aria-label={`Link ${i + 1} label`} className={input} placeholder="Label" value={link.label} onChange={(e) => update(value.map((l, j) => (j === i ? { ...l, label: e.target.value } : l)))} />
					<input aria-label={`Link ${i + 1} address`} className={input} placeholder="https://" value={link.href} onChange={(e) => update(value.map((l, j) => (j === i ? { ...l, href: e.target.value } : l)))} />
					<button type="button" className="text-sm text-red-700" onClick={() => update(value.filter((_, j) => j !== i))}>
						Remove
					</button>
				</div>
			))}
			<button type="button" className="text-sm underline" onClick={() => update([...value, { label: '', href: '' }])}>
				Add link
			</button>
			{error && <p className="text-sm text-red-700" role="alert">{error}</p>}
		</fieldset>
	);
}

function PublishInput({ values, set, error }: { values: Values; set: Props['set']; error?: string }) {
	const state = publishState(values.status, values.publishedAt);
	return (
		<fieldset className="space-y-2 rounded-md border border-neutral-200 p-3">
			<legend className="px-1 text-sm font-medium">Publishing</legend>
			<div className="flex gap-4 text-sm">
				{(['draft', 'published'] as const).map((status) => (
					<label key={status} className="flex items-center gap-1">
						<input type="radio" name="status" checked={values.status === status} onChange={() => set({ status })} />
						{status === 'draft' ? 'Draft' : 'Published'}
					</label>
				))}
			</div>
			<label htmlFor="field-publishedAt" className="block text-sm">
				Publish date
			</label>
			<input
				id="field-publishedAt"
				type="datetime-local"
				className={input}
				value={toLocalInput(values.publishedAt as string | null)}
				onChange={(e) => set({ publishedAt: fromLocalInput(e.target.value) })}
			/>
			<p className="text-xs text-neutral-500">
				{state === 'scheduled' ? 'Scheduled: goes live on this date.' : 'Leave empty to use the time you publish.'}
			</p>
			{error && <p className="text-sm text-red-700" role="alert">{error}</p>}
		</fieldset>
	);
}
