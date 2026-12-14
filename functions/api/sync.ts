import type { ServerEnv } from '../../server/env';
import { handleSyncPull, handleSyncPush } from '../../server/sync';

/**
 * GET /api/sync?since=<cursor>: the records changed since the cursor; see server/sync.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestGet: PagesFunction<ServerEnv> = context => handleSyncPull(context.request, context.env);

/**
 * POST /api/sync: stores the device's changed records; see server/sync.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestPost: PagesFunction<ServerEnv> = context => handleSyncPush(context.request, context.env);
