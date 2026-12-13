/**
 * GET /api/imported-weights, behind the Access login: the weigh-ins the
 * Shortcut sent for the signed-in user, for the app to add to its weight history.
 */
import { accessUser } from './accessAuth';
import type { KeyFetcher } from './accessAuth';
import type { ServerEnv } from './env';
import type { HealthWeight } from './healthWeight';
import { HTTP, json, notConfigured } from './http';
import { ensureSchema } from './schema';

// The app only needs recent weigh-ins; older ones it has already pulled.
const MAX_WEIGHTS = 400;

/**
 * Lists the user's imported weigh-ins, newest first.
 * @param request - The incoming request
 * @param env - The function's environment
 * @param fetchKeys - Where the Access public keys come from; replaced in tests
 * @returns 200 with `{ weights }`, 401 without a login, 503 before the setup
 */
export const listImportedWeights = async (request: Request, env: ServerEnv, fetchKeys?: KeyFetcher): Promise<Response> => {
    if (!env.DB || !env.ACCESS_AUD || !env.ACCESS_TEAM_DOMAIN) return notConfigured();
    const user = await accessUser(request, env, fetchKeys);
    if (!user) return json(HTTP.unauthorized, { error: 'not-signed-in' });

    await ensureSchema(env.DB);
    const { results } = await env.DB
        .prepare('SELECT kg, measured_at AS measuredAt FROM health_weights WHERE user = ? ORDER BY measured_at DESC LIMIT ?')
        .bind(user, MAX_WEIGHTS)
        .all<HealthWeight>();
    return json(HTTP.ok, { weights: results });
};
