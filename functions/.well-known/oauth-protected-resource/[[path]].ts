import type { ServerEnv } from '../../../server/env';
import { handleResourceMetadata } from '../../../server/oauth/oauthClients';

/**
 * GET /.well-known/oauth-protected-resource, and the same with /api/mcp after it
 * (RFC 9728 lets clients ask either): where /api/mcp's sign-in is; see server/oauth/oauthClients.ts.
 * @param context - The request Pages hands the function
 * @returns The response
 */
export const onRequestGet: PagesFunction<ServerEnv> = context => handleResourceMetadata(context.request);
