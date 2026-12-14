import type { ServerEnv } from '../../../server/env';
import { handleCallback } from '../../../server/oauth/githubSignIn';

/**
 * GET /api/mcp/callback: GitHub hands the user back; see server/oauth/githubSignIn.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestGet: PagesFunction<ServerEnv> = context => handleCallback(context.request, context.env);
