import { exportJWK, generateKeyPair, SignJWT, createLocalJWKSet, type JWK } from 'jose';
import { beforeAll, expect, test } from 'vitest';
import { verifyAccess, type AccessConfig } from './access';

const team = 'team.cloudflareaccess.com';
let config: AccessConfig;
let key: CryptoKey;
let otherKey: CryptoKey;

beforeAll(async () => {
	const pair = await generateKeyPair('RS256');
	key = pair.privateKey;
	otherKey = (await generateKeyPair('RS256')).privateKey;
	const jwk: JWK = { ...(await exportJWK(pair.publicKey)), kid: 'k1', alg: 'RS256' };
	config = { teamDomain: team, aud: 'aud1', adminEmail: 'Owner@Example.com', jwks: createLocalJWKSet({ keys: [jwk] }) };
});

const token = (over: { iss?: string; aud?: string; email?: string; exp?: string; signer?: CryptoKey } = {}) =>
	new SignJWT({ email: over.email ?? 'owner@example.com' })
		.setProtectedHeader({ alg: 'RS256', kid: 'k1' })
		.setIssuer(over.iss ?? `https://${team}`)
		.setAudience(over.aud ?? 'aud1')
		.setIssuedAt()
		.setExpirationTime(over.exp ?? '1h')
		.sign(over.signer ?? key);

const req = (jwt?: string) =>
	new Request('https://x.dev/api/admin/me', jwt ? { headers: { 'Cf-Access-Jwt-Assertion': jwt } } : {});

test('valid token for the admin passes', async () => {
	expect(await verifyAccess(req(await token()), config)).toEqual({ ok: true, email: 'owner@example.com' });
});

test('missing header is 401', async () => {
	expect(await verifyAccess(req(), config)).toMatchObject({ ok: false, status: 401 });
});

test.each([
	['bad signature', () => token({ signer: otherKey })],
	['wrong audience', () => token({ aud: 'other' })],
	['wrong issuer', () => token({ iss: 'https://evil.cloudflareaccess.com' })],
	['expired', () => token({ exp: '-1m' })],
])('%s is 401', async (_name, make) => {
	expect(await verifyAccess(req(await make()), config)).toMatchObject({ ok: false, status: 401 });
});

test('another email is 403', async () => {
	expect(await verifyAccess(req(await token({ email: 'x@example.com' })), config)).toMatchObject({ ok: false, status: 403 });
});

test.each(['teamDomain', 'aud', 'adminEmail'] as const)('missing %s fails closed', async (field) => {
	expect(await verifyAccess(req(await token()), { ...config, [field]: '' })).toMatchObject({ ok: false, status: 401 });
});
