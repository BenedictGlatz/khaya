import type { ServerEnv } from '../../../server/env';
import { handleToken } from '../../../server/oauth/oauthToken';

/**
 * POST /api/mcp/token: codes and refresh tokens for tokens; see server/oauth/oauthToken.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestPost: PagesFunction<ServerEnv> = context => handleToken(context.request, context.env);
