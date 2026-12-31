import type { ServerEnv } from '../../server/env';
import { listImportedSteps } from '../../server/healthSteps';

/**
 * GET /api/imported-steps: the user's steps from Apple Health; see server/healthSteps.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestGet: PagesFunction<ServerEnv> = context => listImportedSteps(context.request, context.env);
