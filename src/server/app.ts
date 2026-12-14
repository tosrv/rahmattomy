import { Hono } from 'hono';
import { createAdminApi, type AdminOptions } from './api/admin';
import { ApiError } from './api/errors';
import { mediaRoutes } from './api/media';
import { publicApi } from './api/public';

/** Renders a page with Astro. Injected because Astro's handler only loads in the Workers runtime. */
export type RenderSite = (request: Request, env: Env, ctx: ExecutionContext) => Promise<Response>;

function isMalformed(url: string) {
	try {
		decodeURIComponent(new URL(url).pathname);
		return false;
	} catch {
		return true;
	}
}

export function createApp(renderSite: RenderSite, options: AdminOptions = { devBypass: false }) {
	const app = new Hono<{ Bindings: Env }>();

	app.use(async (c, next) => {
		await next();
		// Widened because generated types only know the staging value.
		const siteEnv: string = c.env.SITE_ENV;
		if (siteEnv !== 'production') c.header('X-Robots-Tag', 'noindex');
	});

	app.route('/api/public', publicApi);
	app.route('/api/admin', createAdminApi(options));
	app.all('/api/*', (c) => c.notFound());
	app.route('/media', mediaRoutes);
	app.all('/media/*', (c) => c.text('Not found', 404));

	// Existing CMS files are served before the Worker runs, so only unmatched paths reach this.
	app.get('/admin/*', (c) => {
		const lastSegment = c.req.path.split('/').at(-1) ?? '';
		if (lastSegment.includes('.')) return c.text('Not found', 404);
		return c.env.ASSETS.fetch(new Request(new URL('/admin/', c.req.url)));
	});

	app.all('*', (c) => {
		// Astro answers malformed URLs with a blank page, so ask for one that does not exist instead.
		const request = isMalformed(c.req.url) ? new Request(new URL('/malformed-url/', c.req.url)) : c.req.raw;
		return renderSite(request, c.env, c.executionCtx as ExecutionContext);
	});

	app.notFound((c) => c.json({ error: { code: 'not_found', message: 'Not found' } }, 404));

	app.onError((error, c) => {
		if (error instanceof ApiError) {
			const body = { code: error.code, message: error.message, ...(error.fields && { fields: error.fields }) };
			return c.json({ error: body }, error.status);
		}
		console.error(error);
		return c.json({ error: { code: 'internal_error', message: 'Something went wrong' } }, 500);
	});

	return app;
}
