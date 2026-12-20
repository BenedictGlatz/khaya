/**
 * POST /api/shortcut/weight: the iOS Shortcut sends the newest weight from
 * Apple Health here, and the body fat a smart scale measured with it (#319). The path is let past the Access login (a Shortcut cannot
 * sign in); the personal import key in the `Authorization` header says whose
 * weight it is instead.
 */
import { isBodyFatPercent } from '@core/calculations/bodyFat';
import type { ServerEnv } from './env';
import { HTTP, json, notConfigured } from './http';
import { importKeyUser } from './importKeys';
import { ensureSchema } from './schema';

/** Weights outside this range (kg) are typing or unit mistakes, not weigh-ins. */
export const MIN_WEIGHT_KG = 20;
export const MAX_WEIGHT_KG = 400;

/**
 * How far apart, in ms, the weight and the body fat may have been measured to
 * count as one weigh-in. A scale writes both at once; a body fat from another
 * day is the latest one Health has, not one of this weigh-in.
 */
export const SAME_WEIGH_IN_MS = 15 * 60 * 1000;

// A body fat at or below this is a fraction (0.185), as Health stores it, not a percentage.
const LARGEST_FRACTION = 1;

// A measurement may come from a phone whose clock is slightly ahead.
const ALLOWED_FUTURE_MS = 24 * 60 * 60 * 1000;
const EARLIEST_MEASUREMENT = Date.UTC(2000, 0, 1);

/** A weigh-in as the server stores it. */
export interface HealthWeight {
    kg: number;
    /** When the scale measured it, as an ISO timestamp in UTC. */
    measuredAt: string;
    /** Body fat in % measured with it (#319), if the scale gave one. */
    bodyFat?: number;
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

// A number from the Shortcut: a number, or text with a decimal comma and a unit ("82,4 kg", "18,5 %").
const readNumber = (value: unknown): number => {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') return parseFloat(value.replace(',', '.'));
    return Number.NaN;
};

// Nothing sent: no field, an empty text or an empty list (Health had no sample).
const isNothing = (value: unknown): boolean =>
    value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);

/**
 * Reads the body fat sent with a weigh-in: a percentage, or a fraction as
 * Health stores it. One measured too far from the weight is left out.
 * @param raw - The body's `bodyFat` and `bodyFatDate`
 * @param measuredAt - When the weight was measured, in ms
 * @returns The body fat in % with one decimal, null when there is none for this weigh-in, or an error
 */
const parseBodyFatOfWeighIn = (
    raw: { bodyFat?: unknown; bodyFatDate?: unknown },
    measuredAt: number,
): number | null | WeightBodyError => {
    const value = unwrapSingle(raw.bodyFat);
    if (isNothing(value)) return null;
    let percent = readNumber(value);
    if (percent > 0 && percent <= LARGEST_FRACTION) percent *= 100;
    if (!isBodyFatPercent(percent)) return { error: 'bodyFat-invalid', received: raw.bodyFat };

    const date = unwrapSingle(raw.bodyFatDate);
    if (!isNothing(date)) {
        const bodyFatMeasured = typeof date === 'string' ? Date.parse(date) : Number.NaN;
        if (!Number.isFinite(bodyFatMeasured)) return { error: 'bodyFatDate-invalid', received: raw.bodyFatDate };
        if (Math.abs(bodyFatMeasured - measuredAt) > SAME_WEIGH_IN_MS) return null;
    }
    return Math.round(percent * 10) / 10;
};

/**
 * Reads the Shortcut's body: `{ "kg": 82.4, "date": "2026-12-13T07:12:00+01:00" }`,
 * optionally with `"bodyFat": 18.5` and its `"bodyFatDate"` (#319). The
 * weight may also be text with a decimal comma or a unit (`"82,4 kg"`),
 * which is what Shortcuts sends from a text field on a German iPhone, and
 * every value may come as a one-element list.
 * @param body - The parsed JSON body
 * @param now - The current time, in ms since 1970
 * @returns The weigh-in, or an error code saying what is wrong
 */
export const parseWeightBody = (body: unknown, now: number): HealthWeight | WeightBodyError => {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        return { error: 'body-not-an-object', received: body };
    }
    const raw = body as { kg?: unknown; date?: unknown; bodyFat?: unknown; bodyFatDate?: unknown };
    const weight = readNumber(unwrapSingle(raw.kg));
    const date = unwrapSingle(raw.date);

    if (!Number.isFinite(weight) || weight < MIN_WEIGHT_KG || weight > MAX_WEIGHT_KG) {
        return { error: 'kg-invalid', received: raw.kg ?? null };
    }

    const measured = typeof date === 'string' ? Date.parse(date) : Number.NaN;
    if (!Number.isFinite(measured) || measured < EARLIEST_MEASUREMENT || measured > now + ALLOWED_FUTURE_MS) {
        return { error: 'date-invalid', received: raw.date ?? null };
    }
    const weighIn: HealthWeight = { kg: Math.round(weight * 10) / 10, measuredAt: new Date(measured).toISOString() };

    const bodyFat = parseBodyFatOfWeighIn(raw, measured);
    if (bodyFat !== null && typeof bodyFat === 'object') return bodyFat;
    if (bodyFat !== null) weighIn.bodyFat = bodyFat;
    return weighIn;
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
    // The body fat has a table of its own, so a weigh-in sent again with it gains it.
    if (parsed.bodyFat !== undefined) {
        await env.DB
            .prepare('INSERT OR REPLACE INTO health_body_fat (user, measured_at, percent) VALUES (?, ?, ?)')
            .bind(user, parsed.measuredAt, parsed.bodyFat)
            .run();
    }
    return json(stored ? HTTP.created : HTTP.ok, { stored, ...parsed });
};
