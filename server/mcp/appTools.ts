/**
 * /api/tools: the same tools as /api/mcp, for the AI chat inside the web app (#559, ADR 0087). Claude's
 * address is let past the Access login, so the app's own login does not reach it; this one lies behind it.
 */
import type { KeyFetcher } from '../accessAuth';
import type { ServerEnv } from '../env';
import { HTTP, json } from '../http';
import { handleMcpPost } from './protocol';

/**
 * Answers one JSON-RPC message of the app.
 * @param request - The incoming request
 * @param env - The function's environment
 * @param fetchKeys - Where the Access public keys come from; replaced in tests
 * @param now - The current time in milliseconds; replaced in tests
 * @returns The answer of the tools; 400 for a request that is not sent as JSON
 */
export const handleAppToolsPost = async (request: Request, env: ServerEnv, fetchKeys?: KeyFetcher, now?: () => number): Promise<Response> => {
    // Another website could make the browser send a plain form or text with the login along, but not JSON.
    if (!request.headers.get('Content-Type')?.startsWith('application/json')) return json(HTTP.badRequest, { error: 'not-json' });
    return handleMcpPost(request, env, fetchKeys, now);
};
