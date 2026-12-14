import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api, ApiFailure } from '../api';
import { publishState, slugify } from './convert';
import { errorFor } from './errors';
import { Field } from './Field';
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

export function ResourceForm({ path, title, fields, id, single, backTo, publicPath, deleteWarning }: Props) {
	const navigate = useNavigate();
	const isNew = !single && !id;
	const [values, setValues] = useState<Values | null>(isNew ? blank(fields) : null);
	/** The item as last loaded or saved, to tell what is live. */
	const [saved, setSavedRow] = useState<Values | null>(null);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [message, setMessage] = useState('');
	const [savedNote, setSaved] = useState('');
	const [busy, setBusy] = useState(false);
	const [slugEdited, setSlugEdited] = useState(!isNew);
	const { lookups, addMedia } = useLookups(fields);
	const itemPath = single ? path : `${path}/${id}`;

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

	if (!values) return <p className="text-sm text-neutral-500">{message || 'Loading…'}</p>;

	const set = (patch: Values) => {
		setSaved('');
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
				navigate(`${backTo ?? path}/${row.id}`, { replace: true });
			} else {
				setValues(fromApi(fields, row));
				setSavedRow(row);
				setSaved('Saved.');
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
		if (!window.confirm(['Delete this item? This cannot be undone.', deleteWarning].filter(Boolean).join(' '))) return;
		try {
			await api('DELETE', itemPath);
			navigate(backTo ?? path);
		} catch (e) {
			setMessage((e as Error).message);
		}
	};

	return (
		<form onSubmit={submit} className="max-w-3xl space-y-5" noValidate>
			<div className="flex items-center justify-between gap-4">
				<h1 className="text-2xl font-bold">{title}</h1>
				{!single && (
					<Link to={backTo ?? path} className="text-sm underline">
						Back to list
					</Link>
				)}
			</div>
			{publicPath && saved && (
				<p className="text-sm text-neutral-600">
					{liveUrl ? (
						<a href={liveUrl} target="_blank" rel="noreferrer" className="font-medium underline">
							View on site <span aria-hidden="true">↗</span>
						</a>
					) : (
						'Not public yet: drafts and scheduled items are hidden from the site.'
					)}
				</p>
			)}
			{message && (
				<p className="rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">
					{message}
				</p>
			)}
			{fields.map((field) => (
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
			))}
			{slugChanged && (
				<p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900" role="status">
					The address changes from {publicPath(String(saved.slug))} to {publicPath(String(values.slug))}. The old address will stop working.
				</p>
			)}
			<div className="flex items-center gap-4 border-t border-neutral-200 pt-4">
				<button type="submit" disabled={busy} className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
					{busy ? 'Saving…' : isNew ? 'Create' : 'Save'}
				</button>
				<span className="text-sm text-green-800" role="status">
					{savedNote}
				</span>
				{!isNew && !single && (
					<button type="button" onClick={remove} className="ml-auto text-sm text-red-700">
						Delete
					</button>
				)}
			</div>
		</form>
	);
}
