import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// Dropping a table also deletes the rows that reference it, even when the migration turns foreign
// keys off. Drizzle generates drops to change constraints, so rewrite such migrations by hand.
test.each(globSync('migrations/*.sql'))('%s drops no tables', (file) => {
	expect(readFileSync(file, 'utf8')).not.toMatch(/drop\s+table/i);
});
