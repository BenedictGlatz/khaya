/**
 * How a client such as Claude finds out how to sign in (the two metadata
 * documents), and how it registers itself (dynamic client registration,
 * RFC 7591). ADR 0017.
 */
import type { ServerEnv } from '../env';
import { HTTP, json, notConfigured } from '../http';
import { ensureSchema } from '../schema';
import { newSecret, saveClient } from './oauthStore';

/** Where the MCP endpoint and the sign-in steps are, below the site's address. */
export const OAUTH_PATHS = {
    mcp: '/api/mcp',
    authorize: '/api/mcp/authorize',
    callback: '/api/mcp/callback',
    token: '/api/mcp/token',
    register: '/api/mcp/register',
    resourceMetadata: '/.well-known/oauth-protected-resource',
} as const;

/** The one scope there is: the meal-planning tools. */
export const MCP_SCOPE = 'mcp';

const MAX_REDIRECT_URIS = 5;
const MAX_CLIENT_NAME_LENGTH = 100;
const MAX_REGISTRATION_BYTES = 10_000;
// Claude's own sites; codes may only go back to them or to this machine (ADR 0017, point 4).
const CLAUDE_HOSTS: ReadonlySet<string> = new Set(['claude.ai', 'claude.com']);
const LOCAL_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Whether a code may be sent to an address: Claude's sites over https, or the
 * local machine (Claude Code waits there for the code).
 * @param uri - A redirect URI a client gave
 * @returns True when allowed
 */
export const isAllowedRedirectUri = (uri: string): boolean => {
    let url: URL;
    try {
        url = new URL(uri);
    } catch {
        return false;
    }
    if (url.hash !== '' || url.username !== '' || url.password !== '') return false;
    if (url.protocol === 'https:' && CLAUDE_HOSTS.has(url.hostname)) return true;
    return (url.protocol === 'http:' || url.protocol === 'https:') && LOCAL_HOSTS.has(url.hostname);
};

/**
 * GET /.well-known/oauth-protected-resource: which server signs users in for /api/mcp (RFC 9728).
 * @param request - The incoming request
 * @returns The metadata
 */
export const handleResourceMetadata = (request: Request): Response => {
    const origin = new URL(request.url).origin;
    return json(HTTP.ok, {
        resource: `${origin}${OAUTH_PATHS.mcp}`,
        authorization_servers: [origin],
        scopes_supported: [MCP_SCOPE],
        bearer_methods_supported: ['header'],
        resource_name: 'Fit Fuel',
    });
};

/**
 * GET /.well-known/oauth-authorization-server: the sign-in steps (RFC 8414).
 * @param request - The incoming request
 * @returns The metadata
 */
export const handleAuthorizationServerMetadata = (request: Request): Response => {
    const origin = new URL(request.url).origin;
    return json(HTTP.ok, {
        issuer: origin,
        authorization_endpoint: `${origin}${OAUTH_PATHS.authorize}`,
        token_endpoint: `${origin}${OAUTH_PATHS.token}`,
        registration_endpoint: `${origin}${OAUTH_PATHS.register}`,
        response_types_supported: ['code'],
        grant_types_supported: ['authorization_code', 'refresh_token'],
        code_challenge_methods_supported: ['S256'],
        token_endpoint_auth_methods_supported: ['none'],
        scopes_supported: [MCP_SCOPE],
    });
};

/**
 * POST /api/mcp/register: a client registers itself. Public clients only
 * (PKCE, no client secret), and only with redirect URIs codes may go to.
 * @param request - The incoming request, a JSON registration
 * @param env - The function's environment
 * @param now - The current time in milliseconds
 * @returns 201 with the client id; 400 with an RFC 7591 error otherwise
 */
export const handleRegister = async (request: Request, env: ServerEnv, now: () => number = Date.now): Promise<Response> => {
    if (!env.DB) return notConfigured();
    const text = await request.text();
    let body: unknown;
    try {
        body = text.length <= MAX_REGISTRATION_BYTES ? JSON.parse(text) : null;
    } catch {
        body = null;
    }
    if (typeof body !== 'object' || body === null) {
        return json(HTTP.badRequest, { error: 'invalid_client_metadata', error_description: 'Expected a JSON object.' });
    }
    const metadata = body as Record<string, unknown>;
    const redirectUris = metadata.redirect_uris;
    const urisValid = Array.isArray(redirectUris)
        && redirectUris.length > 0
        && redirectUris.length <= MAX_REDIRECT_URIS
        && redirectUris.every(uri => typeof uri === 'string' && isAllowedRedirectUri(uri));
    if (!urisValid) {
        return json(HTTP.badRequest, {
            error: 'invalid_redirect_uri',
            error_description: 'Codes are only sent to claude.ai, claude.com or this machine (localhost).',
        });
    }
    const clientName = typeof metadata.client_name === 'string' ? metadata.client_name.slice(0, MAX_CLIENT_NAME_LENGTH) : null;

    await ensureSchema(env.DB);
    const clientId = newSecret();
    const issuedAt = now();
    await saveClient(env.DB, { clientId, redirectUris: redirectUris as string[] }, clientName, issuedAt);
    return json(HTTP.created, {
        client_id: clientId,
        client_id_issued_at: Math.floor(issuedAt / 1000),
        client_name: clientName ?? undefined,
        redirect_uris: redirectUris,
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
    });
};
