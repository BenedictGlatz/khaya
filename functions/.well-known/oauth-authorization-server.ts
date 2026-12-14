import type { ServerEnv } from '../../server/env';
import { handleAuthorizationServerMetadata } from '../../server/oauth/oauthClients';

/**
 * GET /.well-known/oauth-authorization-server: how Claude signs in; see server/oauth/oauthClients.ts.
 * @param context - The request Pages hands the function
 * @returns The response
 */
export const onRequestGet: PagesFunction<ServerEnv> = context => handleAuthorizationServerMetadata(context.request);
