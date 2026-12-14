/**
 * @jest-environment node
 */
import { bytesToBase64Url } from './base64url';
import { accessUser, verifyAccessToken } from './accessAuth';
import type { KeyFetcher } from './accessAuth';
import { createTestSigner } from './accessToken.test-helper';
import type { TestSigner } from './accessToken.test-helper';

const TEAM = 'team.cloudflareaccess.com';
const AUD = 'aud-tag';
const NOW = 1_800_000_000;
let signToken: TestSigner['signToken'];
let keys: KeyFetcher;

beforeAll(async () => {
    ({ signToken, keys } = await createTestSigner());
});

const encode = (value: object): string => bytesToBase64Url(new TextEncoder().encode(JSON.stringify(value)));

const goodClaims = { aud: [AUD], iss: `https://${TEAM}`, exp: NOW + 60, email: 'Me@Example.org' };

describe('verifyAccessToken', () => {
    it('accepts a valid token and returns the e-mail lower-cased', async () => {
        expect(await verifyAccessToken(await signToken(goodClaims), TEAM, AUD, NOW, keys)).toBe('me@example.org');
    });

    it.each([
        ['another audience', { ...goodClaims, aud: ['other'] }],
        ['another issuer', { ...goodClaims, iss: 'https://evil.example' }],
        ['an expired token', { ...goodClaims, exp: NOW - 1 }],
        ['no e-mail', { ...goodClaims, email: undefined }],
    ])('refuses %s', async (_name, claims) => {
        expect(await verifyAccessToken(await signToken(claims), TEAM, AUD, NOW, keys)).toBeNull();
    });

    it('refuses an unknown key and a changed payload', async () => {
        expect(await verifyAccessToken(await signToken(goodClaims, 'key-2'), TEAM, AUD, NOW, keys)).toBeNull();
        const [header, , signature] = (await signToken(goodClaims)).split('.');
        const forged = `${header}.${encode({ ...goodClaims, email: 'other@example.org' })}.${signature}`;
        expect(await verifyAccessToken(forged, TEAM, AUD, NOW, keys)).toBeNull();
    });

    it('refuses garbage', async () => {
        expect(await verifyAccessToken('not-a-token', TEAM, AUD, NOW, keys)).toBeNull();
    });
});

describe('accessUser', () => {
    it('is null without the header or the settings', async () => {
        const request = new Request('https://x/api', { headers: { 'Cf-Access-Jwt-Assertion': 'x' } });
        expect(await accessUser(new Request('https://x/api'), { ACCESS_AUD: AUD, ACCESS_TEAM_DOMAIN: TEAM }, keys)).toBeNull();
        expect(await accessUser(request, {}, keys)).toBeNull();
    });
});
