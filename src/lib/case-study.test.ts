import { expect, test } from 'vitest';
import type { CaseStudy } from '../data/types';
import { visibleSections } from './case-study';

test('shows only filled sections, in order', () => {
	const caseStudy: CaseStudy = {
		slug: 'a', projectSlug: 'a', title: 'A', summary: '', status: 'published', publishedAt: '2026-01-01T00:00:00Z',
		sections: { results: 'R', context: 'C', problem: '  ' },
	};
	expect(visibleSections(caseStudy)).toEqual([
		{ key: 'context', title: 'Context and background', html: '<p>C</p>\n' },
		{ key: 'results', title: 'Results', html: '<p>R</p>\n' },
	]);
});
