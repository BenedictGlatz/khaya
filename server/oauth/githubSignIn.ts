/**
 * The sign-in itself (ADR 0017): Claude sends the user to /api/mcp/authorize,
 * which passes them on to GitHub; GitHub sends them back to /api/mcp/callback,
 * which reads their verified e-mails, checks that one of them has synced Fit
 * Fuel data, and sends Claude a one-time code.
 */
import type { ServerEnv } from '../env';
import { HTTP, notConfigured } from '../http';
import { ensureSchema } from '../schema';
import { OAUTH_PATHS } from './oauthClients';
import { findClient, hasSyncedData, saveCode, savePending, takePending } from './oauthStore';
import type { Grant } from './oauthStore';

/** Fetches from GitHub; replaced in tests. */
export type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const GITHUB_EMAILS_URL = 'https://api.github.com/user/emails';
// A PKCE challenge is the base64url of a SHA-256: 43 characters.
const CODE_CHALLENGE = /^[A-Za-z0-9_-]{43}$/;
const MAX_STATE_LENGTH = 500;

/**
 * A short page for the person in the browser, when the sign-in cannot go on.
 * @param status - The HTTP status
 * @param message - What went wrong, in a sentence
 * @returns The page
 */
const page = (status: number, message: string): Response =>
    new Response(
        `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">`
        + `<title>Fit Fuel</title><body style="font-family:system-ui;padding:2rem;max-width:32rem">`
        + `<h1>Fit Fuel</h1><p>${message}</p></body>`,
        { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
    );

const redirect = (location: string): Response =>
    new Response(null, { status: HTTP.found, headers: { Location: location, 'Cache-Control': 'no-store' } });

/**
 * Sends the browser back to the client with a result: a code or an error.
 * @param grant - The sign-in, for the address and the client's state
 * @param params - The query to add, such as `{ code }` or `{ error }`
 * @returns The redirect
 */
const backToClient = (grant: Grant, params: Record<string, string>): Response => {
    const url = new URL(grant.redirectUri);
    for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
    if (grant.clientState !== null) url.searchParams.set('state', grant.clientState);
    return redirect(url.toString());
};

/**
 * GET /api/mcp/authorize: checks the client's request and sends the user on to GitHub.
 * @param request - The incoming request
 * @param env - The function's environment
 * @param now - The current time in milliseconds
 * @returns A redirect to GitHub, a redirect back with an error, or a page saying what is wrong
 */
export const handleAuthorize = async (request: Request, env: ServerEnv, now: () => number = Date.now): Promise<Response> => {
    if (!env.DB || !env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) return notConfigured();
    await ensureSchema(env.DB);
    const query = new URL(request.url).searchParams;

    // Until the client and its address are known, errors can only be shown here.
    const client = await findClient(env.DB, query.get('client_id') ?? '');
    if (!client) return page(HTTP.badRequest, 'This app is not registered with Fit Fuel. Add the connector again.');
    const redirectUri = query.get('redirect_uri') ?? (client.redirectUris.length === 1 ? client.redirectUris[0] : undefined);
    if (redirectUri === undefined || !client.redirectUris.includes(redirectUri)) {
        return page(HTTP.badRequest, 'The address to return to does not belong to this app.');
    }

    const clientState = query.get('state');
    const grant: Grant = {
        clientId: client.clientId,
        redirectUri,
        codeChallenge: query.get('code_challenge') ?? '',
        clientState: clientState !== null && clientState.length <= MAX_STATE_LENGTH ? clientState : null,
    };
    if (query.get('response_type') !== 'code') return backToClient(grant, { error: 'unsupported_response_type' });
    if (query.get('code_challenge_method') !== 'S256' || !CODE_CHALLENGE.test(grant.codeChallenge)) {
        return backToClient(grant, { error: 'invalid_request', error_description: 'PKCE with S256 is required.' });
    }

    const state = await savePending(env.DB, grant, now());
    const github = new URL(GITHUB_AUTHORIZE_URL);
    github.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
    github.searchParams.set('redirect_uri', `${new URL(request.url).origin}${OAUTH_PATHS.callback}`);
    github.searchParams.set('scope', 'user:email');
    github.searchParams.set('state', state);
    github.searchParams.set('allow_signup', 'false');
    return redirect(github.toString());
};

/**
 * The verified e-mails of the GitHub user who just signed in, primary first.
 * @param code - The code GitHub handed back
 * @param env - The function's environment, with the GitHub app's id and secret
 * @param redirectUri - The callback address the code was issued for
 * @param fetcher - Fetches from GitHub
 * @returns The lower-cased e-mails, or null when GitHub refused
 */
const githubEmails = async (code: string, env: ServerEnv, redirectUri: string, fetcher: Fetcher): Promise<string[] | null> => {
    const tokenResponse = await fetcher(GITHUB_TOKEN_URL, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: redirectUri }),
    });
    const tokenBody = (await tokenResponse.json().catch(() => null)) as { access_token?: unknown } | null;
    if (!tokenResponse.ok || typeof tokenBody?.access_token !== 'string') return null;

    const emailsResponse = await fetcher(GITHUB_EMAILS_URL, {
        headers: {
            Authorization: `Bearer ${tokenBody.access_token}`,
            Accept: 'application/vnd.github+json',
            'User-Agent': 'fit-fuel',
        },
    });
    const emails = (await emailsResponse.json().catch(() => null)) as unknown;
    if (!emailsResponse.ok || !Array.isArray(emails)) return null;

    const verified: { email: string; primary: boolean }[] = [];
    for (const entry of emails) {
        const { email, verified: isVerified, primary } = (entry ?? {}) as Record<string, unknown>;
        if (typeof email === 'string' && isVerified === true) verified.push({ email: email.toLowerCase(), primary: primary === true });
    }
    verified.sort((a, b) => Number(b.primary) - Number(a.primary));
    return verified.map(entry => entry.email);
};

/**
 * GET /api/mcp/callback: GitHub hands the user back. The first of their verified
 * e-mails with synced data becomes the user; Claude gets a one-time code for them.
 * @param request - The incoming request
 * @param env - The function's environment
 * @param fetcher - Fetches from GitHub; replaced in tests
 * @param now - The current time in milliseconds
 * @returns A redirect back to the client, or a page saying why the sign-in failed
 */
export const handleCallback = async (
    request: Request,
    env: ServerEnv,
    fetcher: Fetcher = fetch,
    now: () => number = Date.now,
): Promise<Response> => {
    if (!env.DB || !env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) return notConfigured();
    await ensureSchema(env.DB);
    const url = new URL(request.url);

    const grant = await takePending(env.DB, url.searchParams.get('state') ?? '', now());
    if (!grant) return page(HTTP.badRequest, 'This sign-in has expired or was already used. Start it again from Claude.');
    const code = url.searchParams.get('code');
    if (code === null) return backToClient(grant, { error: 'access_denied' });

    const emails = await githubEmails(code, env, `${url.origin}${OAUTH_PATHS.callback}`, fetcher);
    if (emails === null) return page(HTTP.badRequest, 'GitHub did not confirm the sign-in. Start it again from Claude.');

    for (const email of emails) {
        if (await hasSyncedData(env.DB, email)) {
            return backToClient(grant, { code: await saveCode(env.DB, grant, email, now()) });
        }
    }
    return page(
        HTTP.forbidden,
        'This GitHub account has no Fit Fuel data yet. Open the Fit Fuel web app once, signed in with the same '
        + 'GitHub account, then connect Claude again.',
    );
};
