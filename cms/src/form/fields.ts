import { listToText, textToList } from './convert';

type Base = { name: string; label: string; hint?: string; required?: boolean };

/** One form field. Values are kept as the input shows them and converted on save. */
export type FieldDef =
	| (Base & { kind: 'text' | 'email' | 'url'; max?: number })
	| (Base & { kind: 'textarea'; max?: number; rows?: number })
	| (Base & { kind: 'markdown' })
	| (Base & { kind: 'slug'; from: string })
	| (Base & { kind: 'number' | 'month' | 'list' | 'checkbox' | 'media' | 'gallery' | 'tags' | 'links' | 'publish' | 'project' | 'sections' | 'seo' })
	| (Base & { kind: 'category'; categoryKind: 'project' | 'post' })
	| (Base & { kind: 'select'; options: { value: string; label: string }[] });

export type Values = Record<string, unknown>;

export function fromApi(fields: FieldDef[], row: Values): Values {
	const values: Values = { ...row };
	for (const field of fields) {
		const value = row[field.name];
		if (field.kind === 'list') values[field.name] = listToText(value);
		else if (field.kind === 'number') values[field.name] = value == null ? '' : String(value);
		else if (field.kind === 'seo') Object.assign(values, { seoTitle: row.seoTitle ?? '', seoDescription: row.seoDescription ?? '' });
		else if (field.kind === 'sections') values[field.name] = row[field.name] ?? {};
		else if (['text', 'email', 'url', 'textarea', 'markdown', 'slug', 'month', 'select'].includes(field.kind))
			values[field.name] = value ?? '';
	}
	return values;
}

export function toApi(fields: FieldDef[], values: Values): Values {
	const body: Values = {};
	for (const field of fields) {
		const value = values[field.name];
		if (field.kind === 'publish') {
			body.status = values.status ?? 'draft';
			body.publishedAt = values.publishedAt ?? null;
		} else if (field.kind === 'seo') {
			body.seoTitle = values.seoTitle ?? '';
			body.seoDescription = values.seoDescription ?? '';
		} else if (field.kind === 'sections') body[field.name] = value ?? {};
		else if (field.kind === 'project') body[field.name] = value ?? null;
		else if (field.kind === 'list') body[field.name] = textToList(value);
		else if (field.kind === 'number') body[field.name] = value === '' || value == null ? null : Number(value);
		else if (field.kind === 'checkbox') body[field.name] = Boolean(value);
		else if (field.kind === 'media' || field.kind === 'category') body[field.name] = value ?? null;
		else if (field.kind === 'tags' || field.kind === 'links' || field.kind === 'gallery') body[field.name] = value ?? [];
		else body[field.name] = value ?? '';
	}
	return body;
}

/** Empty values for a new item. */
export function blank(fields: FieldDef[]): Values {
	const values: Values = {};
	for (const field of fields) {
		if (field.kind === 'publish') Object.assign(values, { status: 'draft', publishedAt: null });
		else if (field.kind === 'seo') Object.assign(values, { seoTitle: '', seoDescription: '' });
		else if (field.kind === 'sections') values[field.name] = {};
		else if (field.kind === 'project') values[field.name] = null;
		else if (field.kind === 'checkbox') values[field.name] = false;
		else if (field.kind === 'media' || field.kind === 'category') values[field.name] = null;
		else if (field.kind === 'tags' || field.kind === 'links' || field.kind === 'gallery') values[field.name] = [];
		else if (field.kind === 'select') values[field.name] = field.options[0]?.value ?? '';
		else values[field.name] = '';
	}
	return values;
}
