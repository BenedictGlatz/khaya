import type { ServerEnv } from '../../server/env';
import { handleAppToolsPost } from '../../server/mcp/appTools';

/**
 * POST /api/tools: Claude's tools for the AI chat of the signed-in web app; see server/mcp/appTools.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestPost: PagesFunction<ServerEnv> = context => handleAppToolsPost(context.request, context.env);
