import MarkdownIt from 'markdown-it';

// Raw HTML and script links are blocked by markdown-it's defaults.
const markdown = new MarkdownIt();

export function renderMarkdown(source: string): string {
	return markdown.render(source);
}
