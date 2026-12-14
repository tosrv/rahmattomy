import { ArrowLeft, ExternalLink, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ConfirmButton } from '@/components/ConfirmButton';
import { ErrorAlert, LoadingRows, PageHeader } from '@/components/common';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
};

/** Fields shown in the narrow right column on wide screens. */
const SIDE = new Set<FieldDef['kind']>(['publish', 'seo', 'media', 'category', 'checkbox']);

export function ResourceForm({ path, title, fields, id, single, backTo, publicPath, deleteWarning }: Props) {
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
			if (isNew) {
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
			navigate(listPath);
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
	const main = fields.filter((f) => !SIDE.has(f.kind));
	const details = fields.filter((f) => SIDE.has(f.kind) && !SELF_CARDS.has(f.kind));
	const selfCards = fields.filter((f) => SELF_CARDS.has(f.kind));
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
				<Card>
					<CardContent className="grid gap-6">{main.map(render)}</CardContent>
				</Card>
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
			<div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
				<Button type="submit" disabled={busy}>
					{busy ? 'Saving…' : isNew ? 'Create' : 'Save'}
				</Button>
				{!isNew && !single && (
					<div className="ml-auto">
						<ConfirmButton
							label="Delete"
							title="Delete this item?"
							description={['This cannot be undone.', deleteWarning].filter(Boolean).join(' ')}
							onConfirm={remove}
						/>
					</div>
				)}
			</div>
		</form>
	);
}
