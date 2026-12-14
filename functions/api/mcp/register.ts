import type { ServerEnv } from '../../../server/env';
import { handleRegister } from '../../../server/oauth/oauthClients';

/**
 * POST /api/mcp/register: a client such as Claude registers itself; see server/oauth/oauthClients.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestPost: PagesFunction<ServerEnv> = context => handleRegister(context.request, context.env);
