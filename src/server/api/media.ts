import { Hono } from 'hono';

/** Keys are random names made by the upload API, so anything else is not ours. */
export const MEDIA_KEY = /^[A-Za-z0-9_-]{8,64}\.(jpg|png|webp|gif)$/;

export const mediaRoutes = new Hono<{ Bindings: Env }>();

mediaRoutes.get('/:key', async (c) => {
	const key = c.req.param('key');
	if (!MEDIA_KEY.test(key)) return c.notFound();

	const object = await c.env.MEDIA.get(key, { onlyIf: c.req.raw.headers });
	if (!object) return c.notFound();

	const headers = new Headers();
	object.writeHttpMetadata(headers);
	headers.set('ETag', object.httpEtag);
	headers.set('Cache-Control', 'public, max-age=31536000, immutable');
	headers.set('X-Content-Type-Options', 'nosniff');

	// R2 leaves out the body when the If-None-Match ETag still matches.
	if (!('body' in object)) return new Response(null, { status: 304, headers });
	return new Response(c.req.method === 'HEAD' ? null : object.body, { headers });
});
