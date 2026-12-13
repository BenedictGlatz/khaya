import type { ServerEnv } from '../../server/env';
import { createImportKey } from '../../server/importKeys';

/**
 * POST /api/import-key: a new import key for the signed-in user; see server/importKeys.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestPost: PagesFunction<ServerEnv> = context => createImportKey(context.request, context.env);
