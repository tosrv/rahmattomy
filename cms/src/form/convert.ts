export const slugify = (text: string) =>
	text
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 80)
		.replace(/-+$/, '');

/** ISO time to the value of a datetime-local input, in the browser's time zone. */
export function toLocalInput(iso: string | null | undefined) {
	if (!iso) return '';
	const date = new Date(iso);
	return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : null);

export const listToText = (value: unknown) => (Array.isArray(value) ? value.join(', ') : '');
export const textToList = (value: unknown) =>
	String(value ?? '')
		.split(',')
		.map((item) => item.trim())
		.filter(Boolean);

export type PublishState = 'draft' | 'scheduled' | 'published';
export function publishState(status: unknown, publishedAt: unknown, now = new Date()): PublishState {
	if (status !== 'published') return 'draft';
	return typeof publishedAt === 'string' && publishedAt > now.toISOString() ? 'scheduled' : 'published';
}
