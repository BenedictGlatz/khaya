import type { ServerEnv } from '../../../server/env';
import { handleAuthorize } from '../../../server/oauth/githubSignIn';

/**
 * GET /api/mcp/authorize: Claude's sign-in starts here; see server/oauth/githubSignIn.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestGet: PagesFunction<ServerEnv> = context => handleAuthorize(context.request, context.env);
