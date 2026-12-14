import { useCallback, useEffect, useState } from 'react';
import type { MediaItem } from '../media/upload';
import { api } from '../api';
import type { Lookups } from './Field';
import type { FieldDef } from './fields';

const empty: Lookups = { media: [], categories: [], tags: [], projects: [] };

/** Loads only the option lists the form's fields use. */
export function useLookups(fields: FieldDef[]) {
	const [lookups, setLookups] = useState<Lookups>(empty);
	const needs = (kind: FieldDef['kind']) => fields.some((f) => f.kind === kind);
	const [media, categories, tags, projects] = [needs('media') || needs('gallery'), needs('category'), needs('tags'), needs('project')];

	useEffect(() => {
		let live = true;
		Promise.all([
			media ? api<Lookups['media']>('GET', '/media') : [],
			categories ? api<Lookups['categories']>('GET', '/categories') : [],
			tags ? api<Lookups['tags']>('GET', '/tags') : [],
			projects ? api<Lookups['projects']>('GET', '/projects') : [],
		])
			.then(([m, c, t, p]) => live && setLookups({ media: m, categories: c, tags: t, projects: p }))
			.catch(() => {});
		return () => {
			live = false;
		};
	}, [media, categories, tags, projects]);

	const addMedia = useCallback((item: MediaItem) => setLookups((l) => ({ ...l, media: [item, ...l.media] })), []);
	return { lookups, addMedia };
}
