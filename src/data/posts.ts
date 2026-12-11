import type { Post } from './types';

export const posts: Post[] = [
	// Placeholder for testing the layout. Do not import it into D1.
	{
		slug: 'sample-post',
		title: 'Sample post',
		excerpt: 'A placeholder for checking how articles look. It will be removed before launch.',
		category: 'Sample',
		tags: ['Placeholder'],
		status: 'published',
		publishedAt: '2026-12-11T00:00:00Z',
		body: `This placeholder shows every kind of formatting an article can use, including **bold**, *italic*, \`inline code\`, and [a link](/projects/).

## A heading

> A quote that stands apart from the text around it.

### A smaller heading

- A list item
- Another list item
  - A nested item

1. First step
2. Second step

## Code

\`\`\`ts
export function greet(name: string): string {
	return \`Hello, \${name}. This line is deliberately long so that it has to scroll inside its own box on a phone.\`;
}
\`\`\`

## A table

| Layer | Tool | Purpose |
|---|---|---|
| Site | Astro | Renders pages |
| API | Hono | Routes requests |

---

The end.
`,
	},
];
