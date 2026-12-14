import { useEffect, useState } from 'react';
import { api } from '../api';
import type { Lookups } from './Field';
import type { FieldDef } from './fields';

const empty: Lookups = { media: [], categories: [], tags: [] };

/** Loads only the option lists the form's fields use. */
export function useLookups(fields: FieldDef[]) {
	const [lookups, setLookups] = useState<Lookups>(empty);
	const needs = (kind: FieldDef['kind']) => fields.some((f) => f.kind === kind);
	const [media, categories, tags] = [needs('media'), needs('category'), needs('tags')];

	useEffect(() => {
		let live = true;
		Promise.all([
			media ? api<Lookups['media']>('GET', '/media') : [],
			categories ? api<Lookups['categories']>('GET', '/categories') : [],
			tags ? api<Lookups['tags']>('GET', '/tags') : [],
		])
			.then(([m, c, t]) => live && setLookups({ media: m, categories: c, tags: t }))
			.catch(() => {});
		return () => {
			live = false;
		};
	}, [media, categories, tags]);

	return lookups;
}
