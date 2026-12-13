import type { ServerEnv } from '../../server/env';
import { listImportedWeights } from '../../server/importedWeights';

/**
 * GET /api/imported-weights: the user's weigh-ins from Apple Health; see server/importedWeights.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestGet: PagesFunction<ServerEnv> = context => listImportedWeights(context.request, context.env);
