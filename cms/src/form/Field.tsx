import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { caseStudySections } from '../../../src/data/types';
import { api } from '../api';
import { MediaPicker, Thumb } from '../media/MediaPicker';
import type { MediaItem } from '../media/upload';
import { fromLocalInput, publishState, toLocalInput } from './convert';
import type { FieldDef, Values } from './fields';

export type Lookups = {
	media: MediaItem[];
	categories: { id: number; name: string; kind: string }[];
	tags: { id: number; name: string }[];
	projects: { id: number; title: string }[];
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

/** Native select styled like shadcn inputs; easier on phones than a custom listbox. */
const selectClass =
	'h-9 w-full rounded-md border border-input bg-page focus-visible:bg-background px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 aria-invalid:border-destructive';

const ErrorText = ({ id, error }: { id?: string; error?: string }) =>
	error ? (
		<p id={id} className="text-sm text-destructive" role="alert">
			{error}
		</p>
	) : null;

function Wrapper({ field, error, children }: { field: FieldDef; error?: string; children: ReactNode }) {
	const id = `field-${field.name}`;
	return (
		<div className="grid gap-2">
			<Label htmlFor={id}>
				{field.label}
				{field.required && <span className="text-destructive"> *</span>}
			</Label>
			{children}
			{field.hint && <p className="text-xs text-muted-foreground">{field.hint}</p>}
			<ErrorText id={`${id}-error`} error={error} />
		</div>
	);
}

function Group({ legend, children, error }: { legend: string; children: ReactNode; error?: string }) {
	return (
		<fieldset className="grid gap-2">
			<legend className="mb-2 text-sm font-medium">{legend}</legend>
			{children}
			<ErrorText error={error} />
		</fieldset>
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
					<Input
						{...a11y}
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
					<Textarea {...a11y} rows={field.rows ?? 3} value={text(value)} onChange={(e) => set({ [field.name]: e.target.value })} />
				</Wrapper>
			);
		case 'markdown':
			return (
				<Wrapper field={field} error={error}>
					<MarkdownInput label={field.label} a11y={a11y} value={text(value)} onChange={(v) => set({ [field.name]: v })} />
				</Wrapper>
			);
		case 'checkbox':
			return (
				<div className="flex items-center gap-2">
					<Checkbox id={id} checked={Boolean(value)} onCheckedChange={(checked) => set({ [field.name]: checked === true })} />
					<Label htmlFor={id} className="font-normal">
						{field.label}
					</Label>
				</div>
			);
		case 'select':
			return (
				<Wrapper field={field} error={error}>
					<select {...a11y} className={selectClass} value={text(value)} onChange={(e) => set({ [field.name]: e.target.value })}>
						{field.options.map((o) => (
							<option key={o.value} value={o.value}>
								{o.label}
							</option>
						))}
					</select>
				</Wrapper>
			);
		case 'project':
		case 'category': {
			const options =
				field.kind === 'project'
					? lookups.projects.map((p) => ({ id: p.id, label: p.title }))
					: lookups.categories.filter((c) => field.kind === 'category' && c.kind === field.categoryKind).map((c) => ({ id: c.id, label: c.name }));
			return (
				<Wrapper field={field} error={error}>
					<select
						{...a11y}
						className={selectClass}
						value={value == null ? '' : String(value)}
						onChange={(e) => set({ [field.name]: e.target.value ? Number(e.target.value) : null })}
					>
						<option value="">{field.kind === 'project' ? 'Choose a project' : 'None'}</option>
						{options.map((o) => (
							<option key={o.id} value={o.id}>
								{o.label}
							</option>
						))}
					</select>
				</Wrapper>
			);
		}
		case 'media': {
			const selected = lookups.media.find((m) => m.id === value);
			return (
				<Group legend={field.label} error={error}>
					{field.hint && <p className="-mt-1 text-xs text-muted-foreground">{field.hint}</p>}
					<div className="flex flex-wrap items-center gap-3">
						<Thumb item={selected} />
						{value != null && !selected && <span className="text-sm text-muted-foreground">Image #{String(value)}</span>}
						<MediaPicker label={value == null ? 'Choose image' : 'Change'} media={lookups.media} onAdd={addMedia} onPick={(item) => set({ [field.name]: item.id })} />
						{value != null && (
							<Button type="button" variant="ghost" size="sm" onClick={() => set({ [field.name]: null })}>
								Remove
							</Button>
						)}
					</div>
				</Group>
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
				<Group legend={field.label} error={error}>
					{ids.length === 0 && <p className="text-sm text-muted-foreground">No images in the gallery.</p>}
					<ol className="grid gap-2">
						{ids.map((id, i) => {
							const item = lookups.media.find((m) => m.id === id);
							const name = item?.alt || item?.filename || `image ${i + 1}`;
							return (
								<li key={id} className="flex items-center gap-3 rounded-md border p-2">
									<Thumb item={item} />
									<span className="flex-1 truncate text-sm">{name}</span>
									<Button type="button" variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${name} up`}>
										<ArrowUp />
									</Button>
									<Button type="button" variant="ghost" size="icon-sm" disabled={i === ids.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${name} down`}>
										<ArrowDown />
									</Button>
									<Button type="button" variant="ghost" size="sm" onClick={() => set({ [field.name]: ids.filter((x) => x !== id) })}>
										Remove
									</Button>
								</li>
							);
						})}
					</ol>
					<div>
						<MediaPicker label="Add image" media={lookups.media} onAdd={addMedia} onPick={(item) => !ids.includes(item.id) && set({ [field.name]: [...ids, item.id] })} />
					</div>
				</Group>
			);
		}
		case 'tags': {
			const selected = new Set((value as number[]) ?? []);
			return (
				<Group legend={field.label} error={error}>
					{lookups.tags.length === 0 && <p className="text-sm text-muted-foreground">No tags yet. Add them under Tags.</p>}
					<div className="flex flex-wrap gap-x-4 gap-y-2">
						{lookups.tags.map((tag) => (
							<div key={tag.id} className="flex items-center gap-2">
								<Checkbox
									id={`tag-${tag.id}`}
									checked={selected.has(tag.id)}
									onCheckedChange={(checked) => {
										const next = new Set(selected);
										if (checked === true) next.add(tag.id);
										else next.delete(tag.id);
										set({ [field.name]: [...next] });
									}}
								/>
								<Label htmlFor={`tag-${tag.id}`} className="font-normal">
									{tag.name}
								</Label>
							</div>
						))}
					</div>
				</Group>
			);
		}
		case 'sections': {
			const sections = (value as Record<string, string>) ?? {};
			const filled = caseStudySections.map(([key]) => key).filter((key) => sections[key]?.trim());
			return (
				<TitledCard title={field.label} description="Empty sections are hidden on the site.">
					<Accordion type="multiple" defaultValue={filled}>
						{caseStudySections.map(([key, title]) => (
							<AccordionItem key={key} value={key}>
								<AccordionTrigger className="px-1">
									<span>
										{title}
										{!sections[key]?.trim() && <span className="ml-2 text-xs font-normal text-muted-foreground">(empty)</span>}
									</span>
								</AccordionTrigger>
								{/* h-auto lets the section grow while typing; px-1 leaves room for the focus ring. */}
								<AccordionContent className="h-auto px-1 pb-4">
									<MarkdownInput
										label={title}
										a11y={{ id: `field-section-${key}`, 'aria-label': title }}
										className="min-h-32"
										value={sections[key] ?? ''}
										onChange={(v) => set({ [field.name]: { ...sections, [key]: v } })}
									/>
								</AccordionContent>
							</AccordionItem>
						))}
					</Accordion>
					<ErrorText error={error} />
				</TitledCard>
			);
		}
		case 'links':
			return <LinksInput field={field} value={(value as { label: string; href: string }[]) ?? []} set={set} error={error} />;
		case 'publish':
			return <PublishInput values={values} set={set} error={error} />;
		case 'seo':
			return <SeoInput values={values} set={set} error={error} />;
	}
}

function MarkdownInput({ label, a11y, className = 'min-h-64', value, onChange }: { label: string; a11y: { id: string; 'aria-label'?: string }; className?: string; value: string; onChange: (v: string) => void }) {
	const [tab, setTab] = useState('write');
	const [preview, setPreview] = useState('');
	const [error, setError] = useState('');
	const change = async (next: string) => {
		setTab(next);
		if (next !== 'preview') return;
		setError('');
		try {
			setPreview((await api<{ html: string }>('POST', '/preview', { markdown: value })).html);
		} catch (e) {
			setError((e as Error).message);
		}
	};
	return (
		<Tabs value={tab} onValueChange={change} className="gap-2">
			<TabsList aria-label={`${label} view`}>
				<TabsTrigger value="write">Write</TabsTrigger>
				<TabsTrigger value="preview">Preview</TabsTrigger>
			</TabsList>
			{/* Kept mounted so its label always has a target. */}
			<TabsContent value="write" forceMount className="data-[state=inactive]:hidden">
				<Textarea {...a11y} className={cn('font-mono text-sm', className)} value={value} onChange={(e) => onChange(e.target.value)} />
			</TabsContent>
			<TabsContent value="preview">
				{/* The server renders Markdown with raw HTML disabled. */}
				<div className="prose max-w-none rounded-md border p-4" dangerouslySetInnerHTML={{ __html: preview }} />
			</TabsContent>
			<ErrorText error={error} />
		</Tabs>
	);
}

function LinksInput({ field, value, set, error }: { field: FieldDef; value: { label: string; href: string }[]; set: Props['set']; error?: string }) {
	const update = (next: { label: string; href: string }[]) => set({ [field.name]: next });
	return (
		<Group legend={field.label} error={error}>
			{value.map((link, i) => (
				<div key={i} className="flex gap-2">
					<Input aria-label={`Link ${i + 1} label`} placeholder="Label" value={link.label} onChange={(e) => update(value.map((l, j) => (j === i ? { ...l, label: e.target.value } : l)))} />
					<Input aria-label={`Link ${i + 1} address`} placeholder="https://" value={link.href} onChange={(e) => update(value.map((l, j) => (j === i ? { ...l, href: e.target.value } : l)))} />
					<Button type="button" variant="ghost" size="icon" aria-label={`Remove link ${i + 1}`} onClick={() => update(value.filter((_, j) => j !== i))}>
						<X />
					</Button>
				</div>
			))}
			<div>
				<Button type="button" variant="outline" size="sm" onClick={() => update([...value, { label: '', href: '' }])}>
					<Plus />
					Add link
				</Button>
			</div>
		</Group>
	);
}

/** Fields that bring their own titled card, so the form shell does not wrap them again. */
export const SELF_CARDS = new Set<FieldDef['kind']>(['publish', 'seo', 'sections']);

function TitledCard({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-base">{title}</CardTitle>
				{description && <CardDescription>{description}</CardDescription>}
			</CardHeader>
			<CardContent className="grid gap-4">{children}</CardContent>
		</Card>
	);
}

function PublishInput({ values, set, error }: { values: Values; set: Props['set']; error?: string }) {
	const state = publishState(values.status, values.publishedAt);
	return (
		<TitledCard title="Publishing">
			<fieldset className="grid gap-3" aria-describedby={error ? 'publish-error' : undefined}>
				<legend className="sr-only">Status</legend>
				<RadioGroup value={String(values.status ?? 'draft')} onValueChange={(status) => set({ status })} className="flex gap-4">
					{(['draft', 'published'] as const).map((status) => (
						<div key={status} className="flex items-center gap-2">
							<RadioGroupItem id={`status-${status}`} value={status} />
							<Label htmlFor={`status-${status}`} className="font-normal">
								{status === 'draft' ? 'Draft' : 'Published'}
							</Label>
						</div>
					))}
				</RadioGroup>
				<div className="grid gap-2">
					<Label htmlFor="field-publishedAt">Publish date</Label>
					<Input
						id="field-publishedAt"
						type="datetime-local"
						value={toLocalInput(values.publishedAt as string | null)}
						onChange={(e) => set({ publishedAt: fromLocalInput(e.target.value) })}
					/>
					<p className="text-xs text-muted-foreground">
						{state === 'scheduled' ? 'Scheduled: goes live on this date.' : 'Leave empty to use the time you publish.'}
					</p>
				</div>
				<ErrorText id="publish-error" error={error} />
			</fieldset>
		</TitledCard>
	);
}

function SeoInput({ values, set, error }: { values: Values; set: Props['set']; error?: string }) {
	const title = String(values.seoTitle ?? '');
	const description = String(values.seoDescription ?? '');
	const count = (n: number, max: number) => <span className={cn('tabular-nums', n > max ? 'text-destructive' : 'text-muted-foreground')}>{n}/{max}</span>;
	return (
		<TitledCard title="Search and sharing" description="Leave empty to use the title and summary.">
			<div className="grid gap-2">
				<Label htmlFor="field-seoTitle" className="flex justify-between">
					SEO title {count(title.length, 70)}
				</Label>
				<Input id="field-seoTitle" value={title} maxLength={70} onChange={(e) => set({ seoTitle: e.target.value })} />
			</div>
			<div className="grid gap-2">
				<Label htmlFor="field-seoDescription" className="flex justify-between">
					SEO description {count(description.length, 160)}
				</Label>
				<Textarea id="field-seoDescription" rows={3} value={description} maxLength={160} onChange={(e) => set({ seoDescription: e.target.value })} />
			</div>
			<ErrorText error={error} />
		</TitledCard>
	);
}
