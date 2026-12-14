/**
 * @jest-environment node
 */
import { bytesToBase64Url } from '../base64url';
import { handleMcpPost } from '../mcp/protocol';
import { ensureSchema } from '../schema';
import { sqliteD1 } from '../sqliteD1.test-helper';
import { pushRecords } from '../sync';
import { handleCallback, handleAuthorize } from './githubSignIn';
import type { Fetcher } from './githubSignIn';
import { handleAuthorizationServerMetadata, handleRegister, handleResourceMetadata, isAllowedRedirectUri } from './oauthClients';
import { LIFETIME } from './oauthStore';
import { handleToken } from './oauthToken';

const ORIGIN = 'https://fit-fuel.example';
const CLAUDE_CALLBACK = 'https://claude.ai/api/mcp/auth_callback';
const ME = 'me@example.org';
const VERIFIER = 'a'.repeat(43) + '-verifier._~';

let env: { DB: D1Database; GITHUB_CLIENT_ID: string; GITHUB_CLIENT_SECRET: string };
let time: number;
const now = (): number => time;

beforeEach(async () => {
    env = { DB: sqliteD1(), GITHUB_CLIENT_ID: 'gh-client', GITHUB_CLIENT_SECRET: 'gh-secret' };
    time = 1_800_000_000_000;
    await ensureSchema(env.DB);
    // Only an account that has synced may connect Claude.
    await pushRecords(env.DB, ME, [{ key: '@fit_fuel_dishes', part: '1', value: '{"id":1,"name":"Soup","servings":1}', updatedAt: 1 }]);
});

const challengeOf = async (verifier: string): Promise<string> =>
    bytesToBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));

// GitHub, as far as the callback talks to it: the token exchange and the e-mail list.
const fakeGitHub = (emails: unknown[]): Fetcher & jest.Mock => jest.fn(async (input: string) => {
    if (input.includes('login/oauth/access_token')) return Response.json({ access_token: 'gh-token' });
    if (input.includes('/user/emails')) return Response.json(emails);
    return new Response(null, { status: 404 });
});

const register = async (redirectUris: unknown = [CLAUDE_CALLBACK]): Promise<Response> =>
    handleRegister(new Request(`${ORIGIN}/api/mcp/register`, {
        method: 'POST',
        body: JSON.stringify({ client_name: 'Claude', redirect_uris: redirectUris }),
    }), env, now);

const authorizeUrl = (clientId: string, challenge: string, extra: Record<string, string> = {}): string => {
    const query = new URLSearchParams({
        response_type: 'code', client_id: clientId, redirect_uri: CLAUDE_CALLBACK,
        code_challenge: challenge, code_challenge_method: 'S256', state: 'claude-state', ...extra,
    });
    return `${ORIGIN}/api/mcp/authorize?${query}`;
};

const token = (form: Record<string, string>): Promise<Response> =>
    handleToken(new Request(`${ORIGIN}/api/mcp/token`, { method: 'POST', body: new URLSearchParams(form).toString() }), env, now);

// The whole sign-in up to the code Claude receives.
const signIn = async (emails: unknown[] = [{ email: 'Me@Example.org', verified: true, primary: true }]) => {
    const { client_id: clientId } = await (await register()).json() as { client_id: string };
    const toGitHub = await handleAuthorize(new Request(authorizeUrl(clientId, await challengeOf(VERIFIER))), env, now);
    const githubUrl = new URL(toGitHub.headers.get('Location') ?? '');
    const state = githubUrl.searchParams.get('state') ?? '';
    const back = await handleCallback(new Request(`${ORIGIN}/api/mcp/callback?code=gh-code&state=${state}`), env, fakeGitHub(emails), now);
    const location = back.headers.get('Location');
    const code = location ? new URL(location).searchParams.get('code') : null;
    return { clientId, githubUrl, back, location, code };
};

const callMcp = (accessToken: string): Promise<Response> =>
    handleMcpPost(new Request(`${ORIGIN}/api/mcp`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'list_dishes' } }),
    }), env, undefined, now);

describe('Claude\'s sign-in', () => {
    it('publishes where and how to sign in', async () => {
        const resource = await handleResourceMetadata(new Request(`${ORIGIN}/.well-known/oauth-protected-resource/api/mcp`)).json();
        expect(resource).toMatchObject({ resource: `${ORIGIN}/api/mcp`, authorization_servers: [ORIGIN] });
        const server = await handleAuthorizationServerMetadata(new Request(`${ORIGIN}/.well-known/oauth-authorization-server`)).json();
        expect(server).toMatchObject({
            issuer: ORIGIN,
            authorization_endpoint: `${ORIGIN}/api/mcp/authorize`,
            token_endpoint: `${ORIGIN}/api/mcp/token`,
            registration_endpoint: `${ORIGIN}/api/mcp/register`,
            code_challenge_methods_supported: ['S256'],
        });
    });

    it('sends codes only to Claude or this machine', async () => {
        expect(isAllowedRedirectUri(CLAUDE_CALLBACK)).toBe(true);
        expect(isAllowedRedirectUri('https://claude.com/api/mcp/auth_callback')).toBe(true);
        expect(isAllowedRedirectUri('http://localhost:33418/callback')).toBe(true);
        expect(isAllowedRedirectUri('http://127.0.0.1:5000/cb')).toBe(true);
        expect(isAllowedRedirectUri('http://claude.ai/cb')).toBe(false);
        expect(isAllowedRedirectUri('https://claude.ai.evil.example/cb')).toBe(false);
        expect(isAllowedRedirectUri('https://evil.example/cb')).toBe(false);
        expect(isAllowedRedirectUri('not a url')).toBe(false);
        expect((await register(['https://evil.example/cb'])).status).toBe(400);
        expect((await register([])).status).toBe(400);
        expect((await register()).status).toBe(201);
    });

    it('signs in through GitHub and opens the user\'s data to Claude', async () => {
        const { clientId, githubUrl, location, code } = await signIn();
        expect(githubUrl.origin + githubUrl.pathname).toBe('https://github.com/login/oauth/authorize');
        expect(githubUrl.searchParams.get('client_id')).toBe('gh-client');
        expect(githubUrl.searchParams.get('redirect_uri')).toBe(`${ORIGIN}/api/mcp/callback`);
        expect(location?.startsWith(`${CLAUDE_CALLBACK}?`)).toBe(true);
        expect(new URL(location ?? '').searchParams.get('state')).toBe('claude-state');

        const tokens = await (await token({ grant_type: 'authorization_code', code: code ?? '', client_id: clientId, code_verifier: VERIFIER, redirect_uri: CLAUDE_CALLBACK })).json() as Record<string, unknown>;
        expect(tokens).toMatchObject({ token_type: 'Bearer', expires_in: 3600, scope: 'mcp' });

        const answer = await (await callMcp(tokens.access_token as string)).json() as { result: { structuredContent: { dishes: { name: string }[] } } };
        expect(answer.result.structuredContent.dishes.map(dish => dish.name)).toEqual(['Soup']);
    });

    it('turns away a GitHub account without synced data, and unverified e-mails', async () => {
        const stranger = await signIn([{ email: 'stranger@example.org', verified: true, primary: true }]);
        expect(stranger.back.status).toBe(403);
        expect(stranger.code).toBeNull();
        const unverified = await signIn([{ email: ME, verified: false, primary: true }]);
        expect(unverified.back.status).toBe(403);
        const secondEmail = await signIn([{ email: 'work@example.org', verified: true, primary: true }, { email: ME, verified: true, primary: false }]);
        expect(secondEmail.code).not.toBeNull();
    });

    it('gives a code once, only with the right verifier and client', async () => {
        const { clientId, code } = await signIn();
        const wrongVerifier = await token({ grant_type: 'authorization_code', code: code ?? '', client_id: clientId, code_verifier: 'b'.repeat(43) });
        expect(wrongVerifier.status).toBe(400);
        // The failed try used the code up.
        const retry = await token({ grant_type: 'authorization_code', code: code ?? '', client_id: clientId, code_verifier: VERIFIER });
        expect(await retry.json()).toMatchObject({ error: 'invalid_grant' });

        const second = await signIn();
        const otherClient = await token({ grant_type: 'authorization_code', code: second.code ?? '', client_id: clientId, code_verifier: VERIFIER });
        expect(otherClient.status).toBe(400);
    });

    it('refuses codes that expired, and sign-ins that waited too long at GitHub', async () => {
        const { clientId, code } = await signIn();
        time += LIFETIME.code + 1;
        expect((await token({ grant_type: 'authorization_code', code: code ?? '', client_id: clientId, code_verifier: VERIFIER })).status).toBe(400);

        const toGitHub = await handleAuthorize(new Request(authorizeUrl(clientId, await challengeOf(VERIFIER))), env, now);
        const state = new URL(toGitHub.headers.get('Location') ?? '').searchParams.get('state') ?? '';
        time += LIFETIME.pending + 1;
        const late = await handleCallback(new Request(`${ORIGIN}/api/mcp/callback?code=x&state=${state}`), env, fakeGitHub([]), now);
        expect(late.status).toBe(400);
    });

    it('replaces a refresh token on use, and ends an access token after an hour', async () => {
        const { clientId, code } = await signIn();
        const first = await (await token({ grant_type: 'authorization_code', code: code ?? '', client_id: clientId, code_verifier: VERIFIER })).json() as Record<string, string>;

        time += LIFETIME.accessToken + 1;
        const expired = await callMcp(first.access_token ?? '');
        expect(expired.status).toBe(401);
        expect(expired.headers.get('WWW-Authenticate')).toBe(
            `Bearer error="invalid_token", resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource"`,
        );

        const refreshed = await (await token({ grant_type: 'refresh_token', refresh_token: first.refresh_token ?? '', client_id: clientId })).json() as Record<string, string>;
        expect((await callMcp(refreshed.access_token ?? '')).status).toBe(200);
        const reused = await token({ grant_type: 'refresh_token', refresh_token: first.refresh_token ?? '', client_id: clientId });
        expect(reused.status).toBe(400);
    });

    it('rejects malformed sign-in requests', async () => {
        const { client_id: clientId } = await (await register()).json() as { client_id: string };
        const challenge = await challengeOf(VERIFIER);
        expect((await handleAuthorize(new Request(authorizeUrl('unknown', challenge)), env, now)).status).toBe(400);
        expect((await handleAuthorize(new Request(authorizeUrl(clientId, challenge, { redirect_uri: 'https://evil.example/cb' })), env, now)).status).toBe(400);
        const plain = await handleAuthorize(new Request(authorizeUrl(clientId, challenge, { code_challenge_method: 'plain' })), env, now);
        expect(new URL(plain.headers.get('Location') ?? '').searchParams.get('error')).toBe('invalid_request');
        expect((await token({ grant_type: 'password' })).status).toBe(400);
        const { GITHUB_CLIENT_SECRET: _unused, ...withoutSecret } = env;
        expect((await handleAuthorize(new Request(authorizeUrl(clientId, challenge)), withoutSecret, now)).status).toBe(503);
    });

    it('points a caller without a token to the sign-in', async () => {
        const response = await handleMcpPost(new Request(`${ORIGIN}/api/mcp`, { method: 'POST', body: '{}' }), { ...env, ACCESS_AUD: 'aud', ACCESS_TEAM_DOMAIN: 'team' }, undefined, now);
        expect(response.status).toBe(401);
        expect(response.headers.get('WWW-Authenticate')).toBe(`Bearer resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource"`);
    });
});
