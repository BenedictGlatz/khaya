import type { ServerEnv } from '../../../server/env';
import { receiveHealthWeight } from '../../../server/healthWeight';

/**
 * POST /api/shortcut/weight: a weigh-in from the iOS Shortcut, let past the Access login; see server/healthWeight.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestPost: PagesFunction<ServerEnv> = context => receiveHealthWeight(context.request, context.env);
