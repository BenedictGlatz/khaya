/**
 * The pulse and the cardio fitness from Apple Health (#556, ADR 0084).
 *
 * POST /api/shortcut/heart: the iOS Shortcut sends the pulse of the last days here, by the hour or as single samples, and the
 * watch's estimates of the cardio fitness, past the Access login, with the personal import key, as with the steps (healthSteps.ts).
 *
 * GET /api/imported-heart, behind the login: the app fetches the pulse of each night, worked out with the nights of
 * healthSleep.ts, and the estimates.
 */
import type { HealthHeartDay } from '@core/utils/heart';
import { CARDIO_LIMITS } from '@core/utils/heart';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { accessUser } from './accessAuth';
import type { KeyFetcher } from './accessAuth';
import type { ServerEnv } from './env';
import { HTTP, json, notConfigured } from './http';
import { importKeyUser } from './importKeys';
import { ensureSchema } from './schema';
import { readList, readMoment } from './shortcutBody';
import type { ShortcutBodyError } from './shortcutBody';

/** The most samples one request may bring: a week of a watch has some thousands, by the hour it is 168. */
export const MAX_SAMPLES = 10000;
/** How many nights the app is given: the eight weeks its line shows, and a few more. */
export const MAX_NIGHTS = 60;
/** With fewer whole hours asleep a night says nothing. */
const MIN_HOURS = 2;

const DAY_MS = 24 * 60 * 60 * 1000;
// A pulse during sport belongs in here too: the Shortcut sends the whole day.
const SAMPLE_LIMITS = { min: 20, max: 250 } as const;
const DATE_LENGTH = 10;
const HOUR_LENGTH = 13;

/** An average of the phone's own hour, 'YYYY-MM-DDTHH'. */
export interface PulseHour {
    hour: string;
    pulse: number;
}

/** What the Shortcut sent, put together. */
export interface HeartBody {
    hours: PulseHour[];
    cardio: { date: string; value: number }[];
}

// A number, or text such as "58", "58,3 count/min" or "44.2 ml/kg/min".
const readNumber = (value: unknown, { min, max }: { min: number; max: number }): number | null => {
    const read = typeof value === 'string' && /^\d/.test(value) ? parseFloat(value.replace(',', '.')) : value;
    return typeof read === 'number' && read >= min && read <= max ? read : null;
};

// Pairs values with their times; a pair that is wrong ends it.
const readPairs = (
    values: readonly unknown[], times: readonly unknown[], limits: { min: number; max: number }, now: number, names: { value: string; time: string },
): { value: number; text: string }[] | ShortcutBodyError => {
    if (values.length !== times.length) return { error: `${names.value}-and-${names.time}-differ`, received: { [names.value]: values.length, [names.time]: times.length } };
    if (values.length > MAX_SAMPLES) return { error: 'too-many-samples', received: values.length };
    const pairs: { value: number; text: string }[] = [];
    for (const [index, given] of values.entries()) {
        const value = readNumber(given, limits);
        if (value === null) return { error: `${names.value}-invalid`, received: given };
        const moment = readMoment(times[index]);
        if (!moment || moment.ms > now + DAY_MS) return { error: `${names.time}-invalid`, received: times[index] };
        pairs.push({ value, text: moment.text });
    }
    return pairs;
};

/**
 * Reads the Shortcut's body: `{ "pulse": …, "start": …, "cardio": …, "cardioStart": … }`, each a list or text with one value on
 * each line. Either pair may be missing.
 * @param body - The parsed JSON body
 * @param now - The current time, in ms since 1970
 * @returns The pulse by the hour and the estimates by day, or an error code saying what is wrong
 */
export const parseHeartBody = (body: unknown, now: number): HeartBody | ShortcutBodyError => {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) return { error: 'body-not-an-object', received: body };
    const raw = body as { pulse?: unknown; start?: unknown; cardio?: unknown; cardioStart?: unknown };
    const pulses = readPairs(readList(raw.pulse), readList(raw.start), SAMPLE_LIMITS, now, { value: 'pulse', time: 'start' });
    if ('error' in pulses) return pulses;
    const estimates = readPairs(readList(raw.cardio), readList(raw.cardioStart), CARDIO_LIMITS, now, { value: 'cardio', time: 'cardioStart' });
    if ('error' in estimates) return estimates;
    if (pulses.length + estimates.length === 0) return { error: 'pulse-invalid', received: raw.pulse ?? null };

    const byHour = new Map<string, number[]>();
    for (const { value, text } of pulses) {
        const hour = text.slice(0, HOUR_LENGTH);
        byHour.set(hour, [...(byHour.get(hour) ?? []), value]);
    }
    // The newest estimate of a day counts.
    const byDay = new Map<string, number>();
    for (const { value, text } of [...estimates].sort((a, b) => a.text.localeCompare(b.text))) byDay.set(text.slice(0, DATE_LENGTH), value);
    return {
        hours: [...byHour].map(([hour, values]) => ({ hour, pulse: Math.round(values.reduce((sum, value) => sum + value, 0) / values.length * 10) / 10 })),
        cardio: [...byDay].map(([date, value]) => ({ date, value })),
    };
};

/** A night as health_sleep keeps it: the day of waking up and the phone's clock times. */
export interface StoredNight {
    date: string;
    asleep: string;
    awake: string;
}

/**
 * The pulse of a night: the average of the hours slept through from beginning to end.
 * @param night - The night
 * @param pulseByHour - The averages by 'YYYY-MM-DDTHH'
 * @returns The pulse, whole, or null with too few hours
 */
export const nightPulse = (night: StoredNight, pulseByHour: ReadonlyMap<string, number>): number | null => {
    const dayBefore = toLocalISODate(addDays(fromLocalISODate(night.date), -1));
    const asleepAt = `${night.asleep > night.awake ? dayBefore : night.date}T${night.asleep}`;
    const awakeHour = `${night.date}T${night.awake}`.slice(0, HOUR_LENGTH);
    const pulses = [...pulseByHour].filter(([hour]) => `${hour}:00` >= asleepAt && hour < awakeHour).map(([, pulse]) => pulse);
    return pulses.length < MIN_HOURS ? null : Math.round(pulses.reduce((sum, pulse) => sum + pulse, 0) / pulses.length);
};

/**
 * Stores what the Shortcut sent, each hour and day in place of the older value.
 * @param request - The incoming request
 * @param env - The function's environment
 * @returns 201 when something is new, 200 when all was there already, 400 for a bad body, 401 for a bad key
 */
export const receiveHealthHeart = async (request: Request, env: ServerEnv): Promise<Response> => {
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
    const heart = parseHeartBody(body, Date.now());
    if ('error' in heart) return json(HTTP.badRequest, heart);

    const now = new Date().toISOString();
    // "WHERE true" keeps SQLite from reading ON CONFLICT as part of a join.
    const hours = await env.DB
        .prepare(`INSERT INTO health_pulse (user, hour, pulse, received_at)
            SELECT ?, json_extract(value, '$.hour'), json_extract(value, '$.pulse'), ? FROM json_each(?) WHERE true
            ON CONFLICT (user, hour) DO UPDATE SET pulse = excluded.pulse, received_at = excluded.received_at
            WHERE health_pulse.pulse <> excluded.pulse`)
        .bind(user, now, JSON.stringify(heart.hours))
        .run();
    const cardio = await env.DB
        .prepare(`INSERT INTO health_cardio (user, day, value, received_at)
            SELECT ?, json_extract(value, '$.date'), json_extract(value, '$.value'), ? FROM json_each(?) WHERE true
            ON CONFLICT (user, day) DO UPDATE SET value = excluded.value, received_at = excluded.received_at
            WHERE health_cardio.value <> excluded.value`)
        .bind(user, now, JSON.stringify(heart.cardio))
        .run();
    const stored = hours.meta.changes + cardio.meta.changes > 0;
    return json(stored ? HTTP.created : HTTP.ok, { stored, hours: heart.hours.length, cardio: heart.cardio });
};

/**
 * Lists the pulse of the signed-in user's nights and their cardio fitness, the newest day first.
 * @param request - The incoming request
 * @param env - The function's environment
 * @param fetchKeys - Where the Access public keys come from; replaced in tests
 * @returns 200 with `{ days }`, 401 without a login, 503 before the setup
 */
export const listImportedHeart = async (request: Request, env: ServerEnv, fetchKeys?: KeyFetcher): Promise<Response> => {
    if (!env.DB || !env.ACCESS_AUD || !env.ACCESS_TEAM_DOMAIN) return notConfigured();
    const user = await accessUser(request, env, fetchKeys);
    if (!user) return json(HTTP.unauthorized, { error: 'not-signed-in' });

    await ensureSchema(env.DB);
    const nights = (await env.DB.prepare('SELECT day AS date, asleep, awake FROM health_sleep WHERE user = ? ORDER BY day DESC LIMIT ?')
        .bind(user, MAX_NIGHTS).all<StoredNight>()).results;
    const hours = (await env.DB.prepare('SELECT hour, pulse FROM health_pulse WHERE user = ? ORDER BY hour DESC LIMIT ?')
        .bind(user, (MAX_NIGHTS + 1) * 24).all<PulseHour>()).results;
    const cardio = (await env.DB.prepare('SELECT day AS date, value FROM health_cardio WHERE user = ? ORDER BY day DESC LIMIT ?')
        .bind(user, MAX_NIGHTS).all<{ date: string; value: number }>()).results;

    const pulseByHour = new Map(hours.map(({ hour, pulse }) => [hour, pulse]));
    const days = new Map<string, HealthHeartDay>();
    for (const night of nights) {
        const pulse = nightPulse(night, pulseByHour);
        if (pulse !== null) days.set(night.date, { date: night.date, pulse });
    }
    for (const { date, value } of cardio) days.set(date, { ...(days.get(date) ?? { date }), cardio: value });
    return json(HTTP.ok, { days: [...days.values()].sort((a, b) => b.date.localeCompare(a.date)) });
};
