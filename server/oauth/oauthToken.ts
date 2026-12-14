/**
 * POST /api/mcp/token (ADR 0017): a client trades its one-time code, with the
 * PKCE verifier, for an access token and a refresh token, and later a refresh
 * token for a new pair. And the check that reads an access token back.
 */
import type { ServerEnv } from '../env';
import { HTTP, json, notConfigured } from '../http';
import { ensureSchema } from '../schema';
import { MCP_SCOPE } from './oauthClients';
import { LIFETIME, findToken, removeToken, saveToken, takeCode, verifierMatches } from './oauthStore';

const MAX_TOKEN_REQUEST_BYTES = 10_000;
// RFC 7636: a verifier is 43 to 128 of these characters.
const CODE_VERIFIER = /^[A-Za-z0-9._~-]{43,128}$/;
const MS_PER_SECOND = 1000;

const oauthError = (status: number, error: string, description: string): Response =>
    json(status, { error, error_description: description });

/**
 * A new access token and refresh token for a user.
 * @param db - The D1 database
 * @param clientId - The client they are for
 * @param user - Whose data they open
 * @param now - The current time in milliseconds
 * @returns The token response
 */
const issueTokens = async (db: D1Database, clientId: string, user: string, now: number): Promise<Response> =>
    json(HTTP.ok, {
        access_token: await saveToken(db, 'access', clientId, user, now),
        token_type: 'Bearer',
        expires_in: LIFETIME.accessToken / MS_PER_SECOND,
        refresh_token: await saveToken(db, 'refresh', clientId, user, now),
        scope: MCP_SCOPE,
    });

/**
 * POST /api/mcp/token, a form (`application/x-www-form-urlencoded`).
 * @param request - The incoming request
 * @param env - The function's environment
 * @param now - The current time in milliseconds
 * @returns 200 with tokens; 400 or 401 with an OAuth error otherwise
 */
export const handleToken = async (request: Request, env: ServerEnv, now: () => number = Date.now): Promise<Response> => {
    if (!env.DB) return notConfigured();
    const text = await request.text();
    if (text.length > MAX_TOKEN_REQUEST_BYTES) return oauthError(HTTP.badRequest, 'invalid_request', 'The request is too large.');
    const form = new URLSearchParams(text);
    const clientId = form.get('client_id') ?? '';
    await ensureSchema(env.DB);
    const time = now();

    switch (form.get('grant_type')) {
        case 'authorization_code': {
            const verifier = form.get('code_verifier') ?? '';
            if (!CODE_VERIFIER.test(verifier)) return oauthError(HTTP.badRequest, 'invalid_request', 'A PKCE code_verifier is required.');
            // The code is used up here, whatever follows: a wrong verifier does not get a second try.
            const grant = await takeCode(env.DB, form.get('code') ?? '', time);
            const matches = grant !== null
                && grant.clientId === clientId
                && (form.get('redirect_uri') === null || form.get('redirect_uri') === grant.redirectUri)
                && await verifierMatches(verifier, grant.codeChallenge);
            if (!grant || !matches) return oauthError(HTTP.badRequest, 'invalid_grant', 'The code is unknown, used, expired or not this client\'s.');
            return issueTokens(env.DB, clientId, grant.user, time);
        }
        case 'refresh_token': {
            const refreshToken = form.get('refresh_token') ?? '';
            const found = await findToken(env.DB, 'refresh', refreshToken, time);
            if (!found || found.clientId !== clientId) {
                return oauthError(HTTP.badRequest, 'invalid_grant', 'The refresh token is unknown, expired or not this client\'s.');
            }
            // A refresh token works once; the client gets a new one with the new access token.
            await removeToken(env.DB, refreshToken, time);
            return issueTokens(env.DB, clientId, found.user, time);
        }
        default:
            return oauthError(HTTP.badRequest, 'unsupported_grant_type', 'Only authorization_code and refresh_token.');
    }
};

/**
 * Whose data a request's `Authorization: Bearer <token>` opens.
 * @param request - The incoming request
 * @param db - The D1 database, its tables in place
 * @param now - The current time in milliseconds
 * @returns The user; null for a missing header; 'invalid' for an unknown or expired token
 */
export const bearerUser = async (request: Request, db: D1Database, now: number): Promise<string | null | 'invalid'> => {
    const header = request.headers.get('Authorization');
    if (header === null || !header.startsWith('Bearer ')) return null;
    const found = await findToken(db, 'access', header.slice('Bearer '.length).trim(), now);
    return found ? found.user : 'invalid';
};
