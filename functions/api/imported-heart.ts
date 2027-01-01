import type { ServerEnv } from '../../server/env';
import { listImportedHeart } from '../../server/healthHeart';

/**
 * GET /api/imported-heart: the user's pulse and cardio fitness from Apple Health; see server/healthHeart.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestGet: PagesFunction<ServerEnv> = context => listImportedHeart(context.request, context.env);
