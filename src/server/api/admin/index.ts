import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { createDb } from '../../db/client';
import { createAdmin } from '../../services/admin';
import { createMediaAdmin, MAX_UPLOAD } from '../../services/admin-media';
import { verifyAccess } from '../../auth/access';
import { ApiError } from '../errors';
import { idParam, mountResource } from './resource';
import { renderMarkdown } from '../../../lib/markdown';
import {
	altInput,
	caseStudyInput,
	categoryInput,
	experienceInput,
	parseBody,
	postInput,
	previewInput,
	profileInput,
	projectInput,
	skillInput,
	tagInput,
} from './validate';

/** Secrets and settings the admin API reads. ADMIN_EMAIL is a secret, so it is not in the generated Env. */
export type AdminBindings = Env & { ACCESS_TEAM_DOMAIN?: string; ACCESS_AUD?: string; ADMIN_EMAIL?: string };
export type AdminEnv = { Bindings: AdminBindings; Variables: { email: string } };
export type AdminOptions = { devBypass: boolean };

export const adminFor = (c: Context<AdminEnv>) => createAdmin(createDb(c.env.DB), () => new Date());

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function createAdminApi({ devBypass }: AdminOptions) {
	const admin = new Hono<AdminEnv>();

	admin.use(async (c, next) => {
		if (devBypass) {
			c.set('email', 'dev@localhost');
		} else {
			const result = await verifyAccess(c.req.raw, {
				teamDomain: c.env.ACCESS_TEAM_DOMAIN ?? '',
				aud: c.env.ACCESS_AUD ?? '',
				adminEmail: c.env.ADMIN_EMAIL ?? '',
			});
			if (!result.ok) throw new ApiError(result.status, result.status === 401 ? 'unauthorized' : 'forbidden', result.message);
			c.set('email', result.email);
		}
		// Blocks cross-site form posts and fetches that ride on the Access cookie.
		if (!SAFE_METHODS.has(c.req.method) && c.req.header('Origin') !== new URL(c.req.url).origin) {
			throw new ApiError(403, 'forbidden', 'Cross-site request blocked');
		}
		c.header('Cache-Control', 'no-store');
		await next();
	});

	admin.get('/me', (c) => c.json({ data: { email: c.get('email') } }));

	mountResource(admin, '/projects', projectInput, (c) => adminFor(c).projects);
	mountResource(admin, '/experience', experienceInput, (c) => adminFor(c).experience);
	mountResource(admin, '/skills', skillInput, (c) => adminFor(c).skills);
	mountResource(admin, '/case-studies', caseStudyInput, (c) => adminFor(c).caseStudies);
	mountResource(admin, '/posts', postInput, (c) => adminFor(c).posts);
	mountResource(admin, '/categories', categoryInput, (c) => adminFor(c).categories);
	mountResource(admin, '/tags', tagInput, (c) => adminFor(c).tags);
	const mediaFor = (c: Context<AdminEnv>) => createMediaAdmin(createDb(c.env.DB), c.env.MEDIA);
	admin.get('/media', async (c) => c.json({ data: await mediaFor(c).list() }));
	// Stops reading once the body passes the limit, with or without Content-Length. Multipart adds a little on top of the file.
	const uploadLimit = bodyLimit({
		maxSize: MAX_UPLOAD + 64 * 1024,
		onError: () => {
			throw new ApiError(413, 'too_large', 'Images can be up to 5 MB');
		},
	});
	admin.post('/media', uploadLimit, async (c) => {
		const form = await c.req.formData().catch(() => {
			throw new ApiError(400, 'bad_request', 'Send the image as multipart form data');
		});
		const file = form.get('file');
		if (!(file instanceof File)) throw new ApiError(422, 'invalid', 'Check the highlighted fields', { file: 'Choose an image' });
		const alt = String(form.get('alt') ?? '').trim().slice(0, 300);
		return c.json({ data: await mediaFor(c).upload(file, alt) }, 201);
	});
	admin.put('/media/:id', async (c) => {
		const id = idParam(c.req.param('id'));
		return c.json({ data: await mediaFor(c).updateAlt(id, (await parseBody(c, altInput)).alt) });
	});
	admin.delete('/media/:id', async (c) => {
		await mediaFor(c).remove(idParam(c.req.param('id')));
		return c.body(null, 204);
	});
	admin.get('/stats', async (c) => c.json({ data: await adminFor(c).stats() }));
	admin.post('/preview', async (c) => c.json({ data: { html: renderMarkdown((await parseBody(c, previewInput)).markdown) } }));
	admin.get('/profile', async (c) => c.json({ data: await adminFor(c).profile.get() }));
	admin.put('/profile', async (c) => c.json({ data: await adminFor(c).profile.save(await parseBody(c, profileInput)) }));

	return admin;
}
