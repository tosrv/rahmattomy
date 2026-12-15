import { ArrowLeft, ExternalLink, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ConfirmButton } from '@/components/ConfirmButton';
import { ErrorAlert, LoadingRows, PageHeader } from '@/components/common';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { FormDrawer } from './FormDrawer';
import { api, ApiFailure } from '../api';
import { publishState, slugify } from './convert';
import { errorFor } from './errors';
import { Field, SELF_CARDS } from './Field';
import { blank, fromApi, toApi, type FieldDef, type Values } from './fields';
import { useLookups } from './useLookups';

type Props = {
	/** API path, like `/projects`. Single-row resources (profile) pass `single`. */
	path: string;
	title: string;
	fields: FieldDef[];
	id?: string;
	single?: boolean;
	backTo?: string;
	publicPath?: (slug: string) => string;
	deleteWarning?: string;
	/** Shows the form in a drawer. `onChanged` runs after a save or delete. */
	drawer?: { open: boolean; onClose: () => void; onChanged: () => void };
};

/** Fields shown in the narrow right column on wide screens. */
const SIDE = new Set<FieldDef['kind']>(['publish', 'seo', 'media', 'category', 'checkbox']);

/** Sits right under the form. On long forms it sticks to the bottom of the screen, and only then looks like a bar. */
function ActionBar({ className, children }: { className?: string; children: ReactNode }) {
	const end = useRef<HTMLDivElement>(null);
	const [stuck, setStuck] = useState(false);
	useEffect(() => {
		const observer = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting));
		observer.observe(end.current!);
		return () => observer.disconnect();
	}, []);
	return (
		<>
			<div
				className={cn(
					'sticky bottom-0 z-10 -mx-4 -mt-3 border-t border-transparent px-4 py-3 md:-mx-8 md:px-8',
					stuck && 'border-border bg-background/95 backdrop-blur',
				)}
			>
				<div className={cn('flex items-center gap-3', className)}>{children}</div>
			</div>
			<div ref={end} className="mt-0! h-px" aria-hidden="true" />
		</>
	);
}

export function ResourceForm({ path, title, fields, id, single, backTo, publicPath, deleteWarning, drawer }: Props) {
	const navigate = useNavigate();
	const isNew = !single && !id;
	const [values, setValues] = useState<Values | null>(isNew ? blank(fields) : null);
	/** The item as last loaded or saved, to tell what is live. */
	const [saved, setSavedRow] = useState<Values | null>(null);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [message, setMessage] = useState('');
	const [busy, setBusy] = useState(false);
	const [slugEdited, setSlugEdited] = useState(!isNew);
	const { lookups, addMedia } = useLookups(fields);
	const itemPath = single ? path : `${path}/${id}`;
	const listPath = backTo ?? path;

	useEffect(() => {
		if (isNew) return;
		let live = true;
		api<Values>('GET', itemPath)
			.then((row) => {
				if (!live) return;
				setValues(fromApi(fields, row));
				setSavedRow(row);
			})
			.catch((e: ApiFailure) => {
				if (!live) return;
				if (single && e.status === 404) setValues(blank(fields));
				else setMessage(e.message);
			});
		return () => {
			live = false;
		};
	}, [itemPath, isNew, single, fields]);

	if (!values) {
		if (drawer) {
			return (
				<FormDrawer title={title} open={drawer.open} onClose={drawer.onClose}>
					<div className="p-4">{message ? <ErrorAlert message={message} /> : <LoadingRows rows={3} />}</div>
				</FormDrawer>
			);
		}
		return (
			<div className="space-y-6">
				<PageHeader title={title} />
				{message ? <ErrorAlert message={message} /> : <LoadingRows rows={6} />}
			</div>
		);
	}

	const set = (patch: Values) => {
		setValues((current) => {
			const next = { ...current, ...patch };
			const slugField = fields.find((f) => f.kind === 'slug');
			if (slugField?.kind === 'slug' && !slugEdited && slugField.from in patch) {
				next[slugField.name] = slugify(String(patch[slugField.from] ?? ''));
			}
			return next;
		});
	};

	const live = saved && publishState(saved.status, saved.publishedAt) === 'published';
	const liveUrl = live && publicPath ? publicPath(String(saved.slug)) : null;
	const slugChanged = live && publicPath && values.slug !== saved.slug;

	const submit = async (event: { preventDefault(): void }) => {
		event.preventDefault();
		setBusy(true);
		setErrors({});
		setMessage('');
		try {
			const row = await api<Values>(isNew ? 'POST' : 'PUT', isNew ? path : itemPath, toApi(fields, values));
			if (drawer) {
				toast.success(isNew ? 'Created.' : 'Saved.');
				drawer.onChanged();
				drawer.onClose();
			} else if (isNew) {
				toast.success('Created.');
				navigate(`${listPath}/${row.id}`, { replace: true });
			} else {
				setValues(fromApi(fields, row));
				setSavedRow(row);
				toast.success('Saved.');
			}
		} catch (e) {
			const failure = e as ApiFailure;
			setErrors(failure.fields ?? {});
			setMessage(failure.message);
		} finally {
			setBusy(false);
		}
	};

	const remove = async () => {
		try {
			await api('DELETE', itemPath);
			toast.success('Deleted.');
			if (drawer) {
				drawer.onChanged();
				drawer.onClose();
			} else navigate(listPath);
		} catch (e) {
			setMessage((e as Error).message);
		}
	};

	const render = (field: FieldDef) => (
		<Field
			key={field.name}
			field={field}
			values={values}
			set={set}
			error={errorFor(field, errors)}
			lookups={lookups}
			addMedia={addMedia}
			onSlugEdited={() => setSlugEdited(true)}
		/>
	);
	const submitLabel = busy ? 'Saving…' : isNew ? 'Create' : 'Save';
	const deleteButton = !isNew && !single && (
		<div className="ml-auto">
			<ConfirmButton
				label="Delete"
				title="Delete this item?"
				description={['This cannot be undone.', deleteWarning].filter(Boolean).join(' ')}
				onConfirm={remove}
			/>
		</div>
	);

	if (drawer) {
		const before = saved ? fromApi(fields, saved) : blank(fields);
		const dirty = JSON.stringify(values) !== JSON.stringify(before);
		return (
			<FormDrawer title={title} open={drawer.open} onClose={drawer.onClose} dirty={dirty} busy={busy}>
				{(requestClose) => (
					<form onSubmit={submit} className="flex min-h-0 flex-1 flex-col" noValidate>
						<div className="grid flex-1 content-start gap-6 overflow-y-auto p-4">
							{message && <ErrorAlert message={message} />}
							{fields.map(render)}
						</div>
						<div className="flex items-center gap-2 border-t p-4">
							<Button type="submit" disabled={busy}>
								{submitLabel}
							</Button>
							<Button type="button" variant="outline" disabled={busy} onClick={requestClose}>
								Cancel
							</Button>
							{deleteButton}
						</div>
					</form>
				)}
			</FormDrawer>
		);
	}

	const main = fields.filter((f) => !SIDE.has(f.kind) && !SELF_CARDS.has(f.kind));
	const mainCards = fields.filter((f) => !SIDE.has(f.kind) && SELF_CARDS.has(f.kind));
	const details = fields.filter((f) => SIDE.has(f.kind) && !SELF_CARDS.has(f.kind));
	const selfCards = fields.filter((f) => SIDE.has(f.kind) && SELF_CARDS.has(f.kind));
	const hasSide = details.length + selfCards.length > 0;

	return (
		<form onSubmit={submit} className="space-y-6" noValidate>
			<PageHeader
				title={title}
				description={
					publicPath && saved ? (
						liveUrl ? (
							<a href={liveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-foreground underline-offset-4 hover:underline">
								View on site <ExternalLink className="size-3.5" aria-hidden="true" />
							</a>
						) : (
							'Not public yet: drafts and scheduled items are hidden from the site.'
						)
					) : undefined
				}
				actions={
					!single && (
						<Button variant="ghost" asChild>
							<Link to={listPath}>
								<ArrowLeft />
								Back to list
							</Link>
						</Button>
					)
				}
			/>
			{message && <ErrorAlert message={message} />}
			<div className={hasSide ? 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]' : 'max-w-3xl'}>
				<div className="grid min-w-0 gap-6">
					<Card>
						<CardContent className="grid gap-6">{main.map(render)}</CardContent>
					</Card>
					{mainCards.map(render)}
				</div>
				{hasSide && (
					<div className="grid gap-6">
						{selfCards.filter((f) => f.kind === 'publish').map(render)}
						{details.length > 0 && (
							<Card>
								<CardHeader>
									<CardTitle className="text-base">Details</CardTitle>
								</CardHeader>
								<CardContent className="grid gap-5">{details.map(render)}</CardContent>
							</Card>
						)}
						{selfCards.filter((f) => f.kind !== 'publish').map(render)}
					</div>
				)}
			</div>
			{slugChanged && (
				<Alert role="status">
					<TriangleAlert />
					<AlertDescription>
						The address changes from {publicPath(String(saved.slug))} to {publicPath(String(values.slug))}. The old address will stop working.
					</AlertDescription>
				</Alert>
			)}
			<ActionBar className={hasSide ? undefined : 'max-w-3xl'}>
				<Button type="submit" disabled={busy}>
					{submitLabel}
				</Button>
				{deleteButton}
			</ActionBar>
		</form>
	);
}
