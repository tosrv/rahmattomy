import { useState, type ReactNode } from 'react';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';

type Props = {
	title: string;
	open: boolean;
	onClose: () => void;
	/** Has unsaved changes: closing asks first. */
	dirty?: boolean;
	/** A save is running: closing waits for it. */
	busy?: boolean;
	children: ReactNode | ((requestClose: () => void) => ReactNode);
};

/** A form that slides in from the right, full width on phones. */
export function FormDrawer({ title, open, onClose, dirty = false, busy = false, children }: Props) {
	const [asking, setAsking] = useState(false);
	const requestClose = () => {
		if (busy) return;
		if (dirty) setAsking(true);
		else onClose();
	};
	return (
		<Sheet open={open} onOpenChange={(next) => !next && requestClose()}>
			<SheetContent aria-describedby={undefined} className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
				<SheetHeader className="border-b pr-12">
					<SheetTitle>{title}</SheetTitle>
				</SheetHeader>
				{typeof children === 'function' ? children(requestClose) : children}
				<AlertDialog open={asking} onOpenChange={setAsking}>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle>Discard your changes?</AlertDialogTitle>
							<AlertDialogDescription>What you changed here has not been saved.</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel>Keep editing</AlertDialogCancel>
							<AlertDialogAction variant="destructive" onClick={onClose}>
								Discard
							</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			</SheetContent>
		</Sheet>
	);
}
