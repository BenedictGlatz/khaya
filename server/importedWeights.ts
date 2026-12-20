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
    return json(HTTP.ok, { weights: await loadHealthWeights(env.DB, user, MAX_WEIGHTS) });
};

/**
 * The weigh-ins the Shortcut sent for a user, newest first, each with the body
 * fat measured with it, if any (#319).
 * @param db - The D1 database, its schema in place
 * @param user - Whose weigh-ins
 * @param limit - How many at most
 * @returns The weigh-ins
 */
export const loadHealthWeights = async (db: D1Database, user: string, limit: number): Promise<HealthWeight[]> => {
    const { results } = await db
        .prepare(`SELECT w.kg, w.measured_at AS measuredAt, f.percent AS bodyFat
            FROM health_weights w
            LEFT JOIN health_body_fat f ON f.user = w.user AND f.measured_at = w.measured_at
            WHERE w.user = ? ORDER BY w.measured_at DESC LIMIT ?`)
        .bind(user, limit)
        .all<{ kg: number; measuredAt: string; bodyFat: number | null }>();
    // A weigh-in without a body fat leaves the field out, as the app expects.
    return results.map(({ kg, measuredAt, bodyFat }) => (bodyFat === null ? { kg, measuredAt } : { kg, measuredAt, bodyFat }));
};
