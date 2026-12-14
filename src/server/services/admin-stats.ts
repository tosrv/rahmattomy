import { sql } from 'drizzle-orm';
import type { Db } from '../db/client';

type Counts = { draft: number; published: number; scheduled: number };
type CountRow = { kind: 'projects' | 'caseStudies' | 'posts'; state: keyof Counts; n: number };
type RecentRow = { type: string; id: number; title: string; updatedAt: string };

/** Content counts by state and the latest edits. Three reads. */
export async function getStats(db: Db, now: Date) {
	const at = now.toISOString();
	const state = sql`CASE WHEN status = 'draft' THEN 'draft' WHEN published_at > ${at} THEN 'scheduled' ELSE 'published' END`;
	const [counts, [totals], recent] = await Promise.all([
		db.all<CountRow>(sql`
			SELECT 'projects' AS kind, ${state} AS state, count(*) AS n FROM projects GROUP BY 2
			UNION ALL SELECT 'caseStudies', ${state}, count(*) FROM case_studies GROUP BY 2
			UNION ALL SELECT 'posts', ${state}, count(*) FROM posts GROUP BY 2`),
		db.all<{ experience: number; skills: number }>(
			sql`SELECT (SELECT count(*) FROM experiences) AS experience, (SELECT count(*) FROM skills) AS skills`,
		),
		db.all<RecentRow>(sql`
			SELECT * FROM (
				SELECT 'project' AS type, id, title, updated_at AS updatedAt FROM projects
				UNION ALL SELECT 'post', id, title, updated_at FROM posts
				UNION ALL SELECT 'experience', id, position || ' at ' || company, updated_at FROM experiences
			) ORDER BY updatedAt DESC LIMIT 5`),
	]);

	const empty = (): Counts => ({ draft: 0, published: 0, scheduled: 0 });
	const result = { projects: empty(), caseStudies: empty(), posts: empty() };
	for (const row of counts) result[row.kind][row.state] = row.n;
	return { ...result, ...totals, recent };
}
