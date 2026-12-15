import { ArrowDown, ArrowUp, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ErrorAlert, LoadingRows, PageHeader } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { api } from '../api';
import { publishState, type PublishState } from './convert';

type Row = Record<string, unknown> & { id: number };
export type Column = { label: string; value: (row: Row) => string };

type Props = { path: string; title: string; columns: Column[]; orderable?: boolean; newLabel: string; linkTo?: string; /** Change it to load the rows again. */ version?: number };

const badge: Record<PublishState, 'secondary' | 'outline' | 'default'> = { draft: 'secondary', scheduled: 'outline', published: 'default' };

export function ResourceList({ path, title, columns, orderable, newLabel, linkTo, version }: Props) {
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
	}, [path, version]);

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
	const name = (row: Row) => columns[0]?.value(row) || 'item';

	return (
		<div className="space-y-6">
			<PageHeader
				title={title}
				actions={
					<Button asChild>
						<Link to={`${base}/new`}>
							<Plus />
							{newLabel}
						</Link>
					</Button>
				}
			/>
			{message && <ErrorAlert message={message} />}
			{!rows && !message && <LoadingRows />}
			{rows?.length === 0 && (
				<Card>
					<CardContent className="py-10 text-center text-sm text-muted-foreground">Nothing here yet.</CardContent>
				</Card>
			)}
			{rows && rows.length > 0 && (
				<Card className="py-0">
					<Table>
						<TableHeader>
							<TableRow>
								{columns.map((c) => (
									<TableHead key={c.label} className="first:pl-4">
										{c.label}
									</TableHead>
								))}
								{hasStatus && <TableHead>Status</TableHead>}
								{orderable && (
									<TableHead className="w-24 pr-4 text-right">
										<span className="sr-only">Order</span>
									</TableHead>
								)}
							</TableRow>
						</TableHeader>
						<TableBody>
							{rows.map((row, i) => {
								const state = publishState(row.status, row.publishedAt);
								return (
									<TableRow key={row.id}>
										{columns.map((c, ci) => (
											<TableCell key={c.label} className={ci === 0 ? 'pl-4 font-medium' : 'text-muted-foreground'}>
												{ci === 0 ? (
													<Link className="hover:underline" to={`${base}/${row.id}`}>
														{c.value(row) || 'Untitled'}
													</Link>
												) : (
													c.value(row)
												)}
											</TableCell>
										))}
										{hasStatus && (
											<TableCell>
												<Badge variant={badge[state]} className="capitalize">
													{state}
												</Badge>
											</TableCell>
										)}
										{orderable && (
											<TableCell className="pr-4 text-right">
												<Button variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${name(row)} up`}>
													<ArrowUp />
												</Button>
												<Button variant="ghost" size="icon-sm" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${name(row)} down`}>
													<ArrowDown />
												</Button>
											</TableCell>
										)}
									</TableRow>
								);
							})}
						</TableBody>
					</Table>
				</Card>
			)}
		</div>
	);
}
