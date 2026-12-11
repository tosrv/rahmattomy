const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'Asia/Jakarta' });

const formatMonth = (month: string) => monthFormat.format(new Date(`${month}-01T00:00:00Z`));

/** Months are YYYY-MM. No end month means current. */
export function formatPeriod(startMonth: string, endMonth?: string): string {
	return `${formatMonth(startMonth)} – ${endMonth ? formatMonth(endMonth) : 'Present'}`;
}

export function formatDate(iso: string): string {
	return dateFormat.format(new Date(iso));
}
