import { afterAll, beforeAll, expect, test } from 'vitest';
import * as schema from '../src/server/db/schema';
import { createTestDb } from '../src/server/db/test-db';
import { createContent } from '../src/server/services/content';
import { buildSeedStatements } from './build-seed';

let testDb: Awaited<ReturnType<typeof createTestDb>>;
let content: ReturnType<typeof createContent>;

const runSeed = async () => {
	for (const statement of buildSeedStatements()) await testDb.d1.prepare(statement).run();
};
const countRows = async () =>
	Promise.all(
		[schema.media, schema.categories, schema.profile, schema.projects, schema.caseStudies, schema.experiences, schema.skills, schema.posts].map(
			(table) => testDb.db.$count(table),
		),
	);

beforeAll(async () => {
	testDb = await createTestDb();
	content = createContent(testDb.db, () => new Date());
	await runSeed();
});
afterAll(() => testDb.dispose());

test('imports everything', async () => {
	expect(await countRows()).toEqual([4, 1, 1, 2, 2, 2, 13, 0]);
});

test('projects', async () => {
	const projects = await content.getFeaturedProjects();
	expect(projects.map(({ slug, image, preview, category }) => ({ slug, image, preview, category }))).toEqual([
		{ slug: 'u-short', image: '/projects/u-short.webp', preview: '/projects/u-short-preview.webp', category: 'Web application' },
		{ slug: 'yellow-store', image: '/projects/yellow-store.webp', preview: '/projects/yellow-store-preview.webp', category: 'Web application' },
	]);
	expect(projects[0].publishedAt).toBe('2026-11-25T00:00:00.000Z');
});

test('case studies', async () => {
	const caseStudies = await content.getCaseStudies();
	expect(caseStudies.map((item) => [item.slug, item.sections.length])).toEqual([['u-short', 4], ['yellow-store', 4]]);
	expect(caseStudies[1].sections[0].html).toContain("<p>Payments run in Midtrans's sandbox");
});

test('experience', async () => {
	const [current, previous] = await content.getExperience();
	expect([current.startMonth, current.endMonth, previous.endMonth]).toEqual(['2026-08', undefined, '2026-08']);
	expect(current.descriptionHtml).toContain('<li>Rebuilt a B2B export-import corporate website');
});

test('skills', async () => {
	expect((await content.getSkillGroups()).map((group) => group.category)).toEqual(['Languages', 'Frontend', 'Backend', 'Tools']);
});

test('profile', async () => {
	const profile = await content.getProfile();
	expect(profile).toMatchObject({
		name: 'Rahmat Tomy Apriliyanto',
		role: 'Full Stack Developer',
		email: 'me@rahmattomy.com',
		location: 'Jakarta Selatan, Indonesia',
		resumeUrl: '/resume/Rahmat%20Tomy%20-%20Full%20Stack%20Developer.pdf',
		socialLinks: [
			{ label: 'GitHub', href: 'https://github.com/tosrv' },
			{ label: 'LinkedIn', href: 'https://linkedin.com/in/rahmat-tomy' },
		],
	});
	expect(profile.biographyHtml).toContain("<p>I'm a developer who enjoys");
});

test('a second import fails and changes nothing', async () => {
	const before = await countRows();
	await expect(runSeed()).rejects.toThrow();
	expect(await countRows()).toEqual(before);
});
