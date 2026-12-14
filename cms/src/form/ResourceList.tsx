import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api';
import { publishState } from './convert';

type Row = Record<string, unknown> & { id: number };
export type Column = { label: string; value: (row: Row) => string };

type Props = { path: string; title: string; columns: Column[]; orderable?: boolean; newLabel: string; linkTo?: string };

const badge = { draft: 'bg-neutral-200', scheduled: 'bg-amber-100 text-amber-900', published: 'bg-green-100 text-green-900' };

export function ResourceList({ path, title, columns, orderable, newLabel, linkTo }: Props) {
	const [rows, setRows] = useState<Row[] | null>(null);
	const [message, setMessage] = useState('');
	const base = linkTo ?? path;

	useEffect(() => {
		let live = true;
		api<Row[]>('GET', path)
			.then((data) => live && setRows(data))
			.catch((e: Error) => live && setMessage(e.message));
		return () => {
			live = false;
		};
	}, [path]);

	const move = async (index: number, by: -1 | 1) => {
		if (!rows) return;
		const next = [...rows];
		[next[index], next[index + by]] = [next[index + by], next[index]];
		setRows(next);
		try {
			await api('PUT', `${path}/order`, { ids: next.map((r) => r.id) });
		} catch (e) {
			setRows(rows);
			setMessage((e as Error).message);
		}
	};

	const hasStatus = rows?.some((r) => 'status' in r);

	return (
		<div className="space-y-4">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-bold">{title}</h1>
				<Link to={`${base}/new`} className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white">
					{newLabel}
				</Link>
			</div>
			{message && <p className="rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">{message}</p>}
			{!rows && !message && <p className="text-sm text-neutral-500">Loading…</p>}
			{rows?.length === 0 && <p className="text-sm text-neutral-500">Nothing here yet.</p>}
			{rows && rows.length > 0 && (
				<table className="w-full text-left text-sm">
					<thead className="border-b border-neutral-300 text-neutral-600">
						<tr>
							{columns.map((c) => (
								<th key={c.label} className="py-2 pr-4 font-medium">{c.label}</th>
							))}
							{hasStatus && <th className="py-2 pr-4 font-medium">Status</th>}
							{orderable && <th className="py-2 font-medium"><span className="sr-only">Order</span></th>}
						</tr>
					</thead>
					<tbody>
						{rows.map((row, i) => {
							const state = publishState(row.status, row.publishedAt);
							return (
								<tr key={row.id} className="border-b border-neutral-200">
									{columns.map((c, ci) => (
										<td key={c.label} className="py-2 pr-4">
											{ci === 0 ? <Link className="font-medium underline-offset-2 hover:underline" to={`${base}/${row.id}`}>{c.value(row) || 'Untitled'}</Link> : c.value(row)}
										</td>
									))}
									{hasStatus && (
										<td className="py-2 pr-4">
											<span className={`rounded px-2 py-0.5 text-xs capitalize ${badge[state]}`}>{state}</span>
										</td>
									)}
									{orderable && (
										<td className="py-2 whitespace-nowrap">
											<button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="px-2 disabled:opacity-30" aria-label={`Move ${c0(columns, row)} up`}>↑</button>
											<button type="button" disabled={i === rows.length - 1} onClick={() => move(i, 1)} className="px-2 disabled:opacity-30" aria-label={`Move ${c0(columns, row)} down`}>↓</button>
										</td>
									)}
								</tr>
							);
						})}
					</tbody>
				</table>
			)}
		</div>
	);
}

const c0 = (columns: Column[], row: Row) => columns[0]?.value(row) ?? 'item';
