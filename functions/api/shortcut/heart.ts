import type { ServerEnv } from '../../../server/env';
import { receiveHealthHeart } from '../../../server/healthHeart';

/**
 * POST /api/shortcut/heart: the pulse and the cardio fitness from the iOS Shortcut, let past the Access login; see server/healthHeart.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestPost: PagesFunction<ServerEnv> = context => receiveHealthHeart(context.request, context.env);
