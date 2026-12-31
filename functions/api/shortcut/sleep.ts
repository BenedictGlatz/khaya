import type { ServerEnv } from '../../../server/env';
import { receiveHealthSleep } from '../../../server/healthSleep';

/**
 * POST /api/shortcut/sleep: the last days' sleep samples from the iOS Shortcut, let past the Access login; see server/healthSleep.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestPost: PagesFunction<ServerEnv> = context => receiveHealthSleep(context.request, context.env);
