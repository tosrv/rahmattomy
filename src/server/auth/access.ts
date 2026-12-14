import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

export type AccessConfig = { teamDomain: string; aud: string; adminEmail: string; jwks?: JWTVerifyGetKey };
export type AccessResult = { ok: true; email: string } | { ok: false; status: 401 | 403; message: string };

const remoteSets = new Map<string, JWTVerifyGetKey>();
function keysFor(teamDomain: string) {
	let set = remoteSets.get(teamDomain);
	if (!set) {
		set = createRemoteJWKSet(new URL(`https://${teamDomain}/cdn-cgi/access/certs`));
		remoteSets.set(teamDomain, set);
	}
	return set;
}

/** Checks the Cloudflare Access token on a request. Fails closed when any setting is missing. */
export async function verifyAccess(request: Request, config: AccessConfig): Promise<AccessResult> {
	const { teamDomain, aud, adminEmail } = config;
	if (!teamDomain || !aud || !adminEmail) return { ok: false, status: 401, message: 'Admin access is not configured' };

	const jwt = request.headers.get('Cf-Access-Jwt-Assertion');
	if (!jwt) return { ok: false, status: 401, message: 'Sign in required' };

	let email: unknown;
	try {
		const { payload } = await jwtVerify(jwt, config.jwks ?? keysFor(teamDomain), {
			issuer: `https://${teamDomain}`,
			audience: aud,
			algorithms: ['RS256'],
		});
		email = payload.email;
	} catch {
		return { ok: false, status: 401, message: 'Sign in required' };
	}

	if (typeof email !== 'string' || email.toLowerCase() !== adminEmail.trim().toLowerCase()) {
		return { ok: false, status: 403, message: 'Not allowed' };
	}
	return { ok: true, email: email.toLowerCase() };
}
