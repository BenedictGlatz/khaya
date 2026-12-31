/**
 * The steps from Apple Health (#546, ADR 0074).
 *
 * POST /api/shortcut/steps: the iOS Shortcut sends the totals of one or
 * several days here, past the Access login, with the personal import key, as
 * with the weight (healthWeight.ts). A day's newer total replaces the older one.
 *
 * GET /api/imported-steps, behind the login: the app fetches them.
 */
import { MAX_STEPS } from '@core/constants';
import { fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { HealthStepsDay } from '@core/utils/steps';
import { accessUser } from './accessAuth';
import type { KeyFetcher } from './accessAuth';
import type { ServerEnv } from './env';
import { HTTP, json, notConfigured } from './http';
import { importKeyUser } from './importKeys';
import { ensureSchema } from './schema';

/** The most days one request may bring, and the most the app is given: it shows the last seven. */
export const MAX_DAYS = 31;

// East of Greenwich the phone's day begins before the server's.
const ALLOWED_FUTURE_MS = 24 * 60 * 60 * 1000;
const EARLIEST_DAY = '2000-01-01';

/** Why a body was refused, with the value that was sent, so the Shortcut shows what went wrong. */
export interface StepsBodyError {
    error: string;
    received?: unknown;
}

// Shortcuts gives several values as a list, or as text with one on each line.
const readList = (value: unknown): unknown[] => {
    const items: unknown[] = Array.isArray(value) ? value : [value];
    return items
        .flatMap(item => (typeof item === 'string' ? item.split('\n').map(line => line.trim()) : [item]))
        .filter(item => item !== undefined && item !== null && item !== '');
};

// A day's total: a number, or text such as "5234", "5.234 Schritte" or "5234,66". Unlike with the
// weight, a separator before exactly three digits stands for the thousands.
const readSteps = (value: unknown): number => {
    if (typeof value === 'number') return Math.round(value);
    if (typeof value !== 'string') return Number.NaN;
    const grouped = /^\d{1,3}(?:[.,'’ \u00a0\u202f]\d{3})+(?!\d)/.exec(value);
    if (grouped) return Number(grouped[0].replace(/\D/g, ''));
    return /^\d/.test(value) ? Math.round(parseFloat(value.replace(',', '.'))) : Number.NaN;
};

// The day as the phone names it: a date alone, or the date of a time with its offset. The time is never
// converted, as that would name another day; one in UTC does not say which day it was for the user.
const readDay = (value: unknown, now: number): string | null => {
    const day = typeof value === 'string' ? /^(\d{4}-\d{2}-\d{2})(?:T.*[^Zz])?$/.exec(value)?.[1] : undefined;
    if (!day || toLocalISODate(fromLocalISODate(day)) !== day) return null;
    return day >= EARLIEST_DAY && day <= toLocalISODate(new Date(now + ALLOWED_FUTURE_MS)) ? day : null;
};

/**
 * Reads the Shortcut's body: `{ "steps": 5234, "date": "2026-12-28" }`, or as
 * many totals as days, each as a list or as text with one on each line.
 * @param body - The parsed JSON body
 * @param now - The current time, in ms since 1970
 * @returns The days with their totals, or an error code saying what is wrong
 */
export const parseStepsBody = (body: unknown, now: number): HealthStepsDay[] | StepsBodyError => {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        return { error: 'body-not-an-object', received: body };
    }
    const raw = body as { steps?: unknown; date?: unknown };
    const totals = readList(raw.steps);
    const dates = readList(raw.date);
    if (totals.length === 0) return { error: 'steps-invalid', received: raw.steps ?? null };
    if (totals.length !== dates.length) return { error: 'steps-and-dates-differ', received: { steps: totals.length, dates: dates.length } };
    if (totals.length > MAX_DAYS) return { error: 'too-many-days', received: totals.length };

    const days = new Map<string, number>();
    for (const [index, total] of totals.entries()) {
        const steps = readSteps(total);
        if (!(steps >= 0 && steps <= MAX_STEPS)) return { error: 'steps-invalid', received: total };
        const date = readDay(dates[index], now);
        if (!date) return { error: 'date-invalid', received: dates[index] };
        // Single samples instead of the day's total: the Shortcut does not group them by day.
        if (days.has(date)) return { error: 'day-sent-twice', received: date };
        days.set(date, steps);
    }
    return [...days].map(([date, steps]) => ({ date, steps }));
};

/**
 * Stores the totals the Shortcut sent, each in place of the day's older one.
 * @param request - The incoming request
 * @param env - The function's environment
 * @returns 201 when a total is new, 200 when all were there already, 400 for a bad body, 401 for a bad key
 */
export const receiveHealthSteps = async (request: Request, env: ServerEnv): Promise<Response> => {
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
    const days = parseStepsBody(body, Date.now());
    if ('error' in days) return json(HTTP.badRequest, days);

    // One statement for all days; "WHERE true" keeps SQLite from reading ON CONFLICT as part of a join.
    const result = await env.DB
        .prepare(`INSERT INTO health_steps (user, day, steps, received_at)
            SELECT ?, json_extract(value, '$.date'), json_extract(value, '$.steps'), ? FROM json_each(?) WHERE true
            ON CONFLICT (user, day) DO UPDATE SET steps = excluded.steps, received_at = excluded.received_at
            WHERE health_steps.steps <> excluded.steps`)
        .bind(user, new Date().toISOString(), JSON.stringify(days))
        .run();
    const stored = result.meta.changes > 0;
    return json(stored ? HTTP.created : HTTP.ok, { stored, days });
};

/**
 * Lists the totals the Shortcut sent for the signed-in user, the newest day first.
 * @param request - The incoming request
 * @param env - The function's environment
 * @param fetchKeys - Where the Access public keys come from; replaced in tests
 * @returns 200 with `{ days }`, 401 without a login, 503 before the setup
 */
export const listImportedSteps = async (request: Request, env: ServerEnv, fetchKeys?: KeyFetcher): Promise<Response> => {
    if (!env.DB || !env.ACCESS_AUD || !env.ACCESS_TEAM_DOMAIN) return notConfigured();
    const user = await accessUser(request, env, fetchKeys);
    if (!user) return json(HTTP.unauthorized, { error: 'not-signed-in' });

    await ensureSchema(env.DB);
    const { results } = await env.DB
        .prepare('SELECT day AS date, steps FROM health_steps WHERE user = ? ORDER BY day DESC LIMIT ?')
        .bind(user, MAX_DAYS)
        .all<HealthStepsDay>();
    return json(HTTP.ok, { days: results });
};
