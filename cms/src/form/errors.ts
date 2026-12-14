import type { FieldDef } from './fields';

/** The message to show under a field, including nested ones like `socialLinks.0.href`. */
export function errorFor(field: FieldDef, errors: Record<string, string>) {
	if (field.kind === 'publish') return errors.status ?? errors.publishedAt;
	const key = Object.keys(errors).find((k) => k === field.name || k.startsWith(`${field.name}.`));
	return key ? errors[key] : undefined;
}
