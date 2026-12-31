import type { ServerEnv } from '../../server/env';
import { listImportedSleep } from '../../server/healthSleep';

/**
 * GET /api/imported-sleep: the user's nights from Apple Health; see server/healthSleep.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestGet: PagesFunction<ServerEnv> = context => listImportedSleep(context.request, context.env);
