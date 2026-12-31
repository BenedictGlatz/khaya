import type { ServerEnv } from '../../../server/env';
import { receiveHealthSteps } from '../../../server/healthSteps';

/**
 * POST /api/shortcut/steps: days' steps from the iOS Shortcut, let past the Access login; see server/healthSteps.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestPost: PagesFunction<ServerEnv> = context => receiveHealthSteps(context.request, context.env);
