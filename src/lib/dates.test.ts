import { expect, test } from 'vitest';
import { formatDate, formatPeriod } from './dates';

test('period', () => expect(formatPeriod('2026-05', '2026-08')).toBe('May 2026 – August 2026'));
test('current period', () => expect(formatPeriod('2026-08')).toBe('August 2026 – Present'));
test('date uses Jakarta time', () => expect(formatDate('2026-12-10T18:00:00Z')).toBe('December 11, 2026'));
