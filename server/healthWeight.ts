/**
 * POST /api/shortcut/weight: the iOS Shortcut sends the newest weight from
 * Apple Health here. The path is let past the Access login (a Shortcut cannot
 * sign in); the personal import key in the `Authorization` header says whose
 * weight it is instead.
 */
import type { ServerEnv } from './env';
import { HTTP, json, notConfigured } from './http';
import { importKeyUser } from './importKeys';
import { ensureSchema } from './schema';

/** Weights outside this range (kg) are typing or unit mistakes, not weigh-ins. */
export const MIN_WEIGHT_KG = 20;
export const MAX_WEIGHT_KG = 400;

// A measurement may come from a phone whose clock is slightly ahead.
const ALLOWED_FUTURE_MS = 24 * 60 * 60 * 1000;
const EARLIEST_MEASUREMENT = Date.UTC(2000, 0, 1);

/** A weigh-in as the server stores it. */
export interface HealthWeight {
    kg: number;
    /** When the scale measured it, as an ISO timestamp in UTC. */
    measuredAt: string;
}

/** Why a body was refused, with the value that was sent, so the Shortcut shows what went wrong. */
export interface WeightBodyError {
    error: string;
    received?: unknown;
}

// "Find Health Samples" returns a list even with limit 1, so a value read from
// it arrives as a one-element array. Such a list stands for its only element.
const unwrapSingle = (value: unknown): unknown =>
    Array.isArray(value) && value.length === 1 ? value[0] : value;

/**
 * Reads the Shortcut's body: `{ "kg": 82.4, "date": "2026-12-13T07:12:00+01:00" }`.
 * The weight may also be text with a decimal comma or a unit (`"82,4 kg"`),
 * which is what Shortcuts sends from a text field on a German iPhone, and
 * either value may come as a one-element list.
 * @param body - The parsed JSON body
 * @param now - The current time, in ms since 1970
 * @returns The weigh-in, or an error code saying what is wrong
 */
export const parseWeightBody = (body: unknown, now: number): HealthWeight | WeightBodyError => {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        return { error: 'body-not-an-object', received: body };
    }
    const raw = body as { kg?: unknown; date?: unknown };
    const kg = unwrapSingle(raw.kg);
    const date = unwrapSingle(raw.date);

    let weight = Number.NaN;
    if (typeof kg === 'number') {
        weight = kg;
    } else if (typeof kg === 'string') {
        weight = parseFloat(kg.replace(',', '.'));
    }
    if (!Number.isFinite(weight) || weight < MIN_WEIGHT_KG || weight > MAX_WEIGHT_KG) {
        return { error: 'kg-invalid', received: raw.kg ?? null };
    }

    const measured = typeof date === 'string' ? Date.parse(date) : Number.NaN;
    if (!Number.isFinite(measured) || measured < EARLIEST_MEASUREMENT || measured > now + ALLOWED_FUTURE_MS) {
        return { error: 'date-invalid', received: raw.date ?? null };
    }
    return { kg: Math.round(weight * 10) / 10, measuredAt: new Date(measured).toISOString() };
};

/**
 * Stores the weigh-in the Shortcut sent. The same measurement sent again is ignored.
 * @param request - The incoming request
 * @param env - The function's environment
 * @returns 201 when stored, 200 when it was already there, 400 for a bad body, 401 for a bad key
 */
export const receiveHealthWeight = async (request: Request, env: ServerEnv): Promise<Response> => {
    if (!env.DB) return notConfigured();
    await ensureSchema(env.DB);

    const user = await importKeyUser(request, env.DB);
    if (!user) return json(HTTP.unauthorized, { error: 'import-key-invalid' });

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return json(HTTP.badRequest, { error: 'body-not-json' });
    }
    const parsed = parseWeightBody(body, Date.now());
    if ('error' in parsed) return json(HTTP.badRequest, parsed);

    const result = await env.DB
        .prepare('INSERT OR IGNORE INTO health_weights (user, measured_at, kg, received_at) VALUES (?, ?, ?, ?)')
        .bind(user, parsed.measuredAt, parsed.kg, new Date().toISOString())
        .run();
    const stored = result.meta.changes > 0;
    return json(stored ? HTTP.created : HTTP.ok, { stored, ...parsed });
};
