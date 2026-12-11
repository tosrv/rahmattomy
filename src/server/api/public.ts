import { Hono, type Context } from 'hono';
import { createDb } from '../db/client';
import { createContent } from '../services/content';

type PublicEnv = { Bindings: Env };

const contentFor = (c: Context<PublicEnv>) => createContent(createDb(c.env.DB), () => new Date());

/** Responds with one item, or the app's JSON 404. */
const item = (c: Context<PublicEnv>, data: object | undefined) => (data ? c.json({ data }) : c.notFound());

export const publicApi = new Hono<PublicEnv>();

publicApi.get('/health', (c) => c.json({ status: 'ok' }));

publicApi.get('/profile', async (c) => c.json({ data: await contentFor(c).getProfile() }));
publicApi.get('/projects', async (c) => c.json({ data: await contentFor(c).getProjects() }));
publicApi.get('/projects/:slug', async (c) => item(c, await contentFor(c).getProject(c.req.param('slug'))));
publicApi.get('/case-studies', async (c) => c.json({ data: await contentFor(c).getCaseStudies() }));
publicApi.get('/case-studies/:slug', async (c) => item(c, await contentFor(c).getCaseStudy(c.req.param('slug'))));
publicApi.get('/experience', async (c) => c.json({ data: await contentFor(c).getExperience() }));
publicApi.get('/skills', async (c) => c.json({ data: await contentFor(c).getSkillGroups() }));
publicApi.get('/posts', async (c) => c.json({ data: await contentFor(c).getPosts() }));
publicApi.get('/posts/:slug', async (c) => item(c, await contentFor(c).getPost(c.req.param('slug'))));
