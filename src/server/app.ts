import { Hono } from 'hono';
import { publicApi } from './api/public';

/** Renders a page with Astro. Injected because Astro's handler only loads in the Workers runtime. */
export type RenderSite = (request: Request, env: Env, ctx: ExecutionContext) => Promise<Response>;

export function createApp(renderSite: RenderSite) {
	const app = new Hono<{ Bindings: Env }>();

	app.use(async (c, next) => {
		await next();
		// Widened because generated types only know the staging value.
		const siteEnv: string = c.env.SITE_ENV;
		if (siteEnv !== 'production') c.header('X-Robots-Tag', 'noindex');
	});

	app.route('/api/public', publicApi);
	app.all('/api/*', (c) => c.json({ error: { code: 'not_found', message: 'Not found' } }, 404));

	app.all('*', (c) => renderSite(c.req.raw, c.env, c.executionCtx as ExecutionContext));

	app.onError((error, c) => {
		console.error(error);
		return c.json({ error: { code: 'internal_error', message: 'Something went wrong' } }, 500);
	});

	return app;
}
