import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { api, ApiFailure } from '../api';
import { slugify } from './convert';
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
};

export function ResourceForm({ path, title, fields, id, single, backTo }: Props) {
	const navigate = useNavigate();
	const isNew = !single && !id;
	const [values, setValues] = useState<Values | null>(isNew ? blank(fields) : null);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [message, setMessage] = useState('');
	const [saved, setSaved] = useState('');
	const [busy, setBusy] = useState(false);
	const [slugEdited, setSlugEdited] = useState(!isNew);
	const { lookups, addMedia } = useLookups(fields);
	const itemPath = single ? path : `${path}/${id}`;

	useEffect(() => {
		if (isNew) return;
		let live = true;
		api<Values>('GET', itemPath)
			.then((row) => live && setValues(fromApi(fields, row)))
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

	const submit = async (event: FormEvent) => {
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
		if (!window.confirm(`Delete this item? This cannot be undone.`)) return;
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
			<div className="flex items-center gap-4 border-t border-neutral-200 pt-4">
				<button type="submit" disabled={busy} className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
					{busy ? 'Saving…' : isNew ? 'Create' : 'Save'}
				</button>
				<span className="text-sm text-green-800" role="status">
					{saved}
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
