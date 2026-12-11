import { expect, test } from 'vitest';
import { renderMarkdown } from './markdown';

test('renders Markdown', () => expect(renderMarkdown('**hi**')).toBe('<p><strong>hi</strong></p>\n'));
test('escapes HTML', () => expect(renderMarkdown('<script>x</script>')).not.toContain('<script>'));
test('blocks script links', () => expect(renderMarkdown('[x](javascript:alert(1))')).not.toContain('href'));
