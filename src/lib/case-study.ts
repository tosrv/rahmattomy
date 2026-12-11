import { caseStudySections, type CaseStudy } from '../data/types';
import { renderMarkdown } from './markdown';

export function visibleSections(caseStudy: CaseStudy) {
	return caseStudySections.flatMap(([key, title]) => {
		const source = caseStudy.sections[key]?.trim();
		return source ? [{ key, title, html: renderMarkdown(source) }] : [];
	});
}
