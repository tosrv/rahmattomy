import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';

/** A page title with an optional description and actions on the right. */
export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
	return (
		<div className="flex flex-wrap items-start justify-between gap-4">
			<div className="space-y-1">
				<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
				{description && <p className="text-sm text-muted-foreground">{description}</p>}
			</div>
			{actions && <div className="flex items-center gap-2">{actions}</div>}
		</div>
	);
}

export function ErrorAlert({ message }: { message: string }) {
	return (
		<Alert variant="destructive" role="alert">
			<CircleAlert />
			<AlertDescription>{message}</AlertDescription>
		</Alert>
	);
}

/** Placeholder rows while data loads. */
export function LoadingRows({ rows = 4 }: { rows?: number }) {
	return (
		<div className="space-y-3" aria-busy="true" aria-label="Loading">
			{Array.from({ length: rows }, (_, i) => (
				<Skeleton key={i} className="h-10 w-full" />
			))}
		</div>
	);
}
