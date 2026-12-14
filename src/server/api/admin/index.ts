import { Hono } from 'hono';
import { verifyAccess } from '../../auth/access';
import { ApiError } from '../errors';

/** Secrets and settings the admin API reads. ADMIN_EMAIL is a secret, so it is not in the generated Env. */
export type AdminBindings = Env & { ACCESS_TEAM_DOMAIN?: string; ACCESS_AUD?: string; ADMIN_EMAIL?: string };
export type AdminEnv = { Bindings: AdminBindings; Variables: { email: string } };
export type AdminOptions = { devBypass: boolean };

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

	return admin;
}
