/**
 * The sleep from Apple Health (#530, ADR 0075).
 *
 * POST /api/shortcut/sleep: the iOS Shortcut sends the sleep samples of the last days here, past the Access
 * login, with the personal import key, as with the steps (healthSteps.ts). They are put together to one night
 * per day; only the nights are kept.
 *
 * GET /api/imported-sleep, behind the login: the app fetches the nights.
 */
import type { HealthSleepNight } from '@core/utils/sleep';
import { fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { accessUser } from './accessAuth';
import type { KeyFetcher } from './accessAuth';
import type { ServerEnv } from './env';
import { HTTP, json, notConfigured } from './http';
import { importKeyUser } from './importKeys';
import { ensureSchema } from './schema';
import { readList } from './shortcutBody';
import type { ShortcutBodyError } from './shortcutBody';
import { mergeSleepSamples } from './sleepNights';
import type { MergedNight, Moment, SleepSample } from './sleepNights';

/** The most nights the app is given: it shows the last seven. */
export const MAX_NIGHTS = 31;
/** The most samples one request may bring: a week of a watch and a second app has some hundreds. */
export const MAX_SAMPLES = 3000;

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_LENGTH = 10;
// A local time with its offset. One in UTC ("Z") does not say what the user's clock showed.
const LOCAL_TIME = /^20\d{2}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d(:\d{2}(\.\d+)?)?[+-]\d{2}:?\d{2}$/;

const readMoment = (value: unknown): Moment | null => {
    if (typeof value !== 'string' || !LOCAL_TIME.test(value)) return null;
    const date = value.slice(0, DATE_LENGTH);
    // Date.parse would turn the 30th of February into a day of March.
    if (toLocalISODate(fromLocalISODate(date)) !== date) return null;
    const ms = Date.parse(value.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
    return Number.isNaN(ms) ? null : { text: value, ms };
};

/**
 * Reads the Shortcut's body: `{ "start": …, "end": …, "kind": … }`, each a list or text with one value on each
 * line, in the same order. The kinds may be left out.
 * @param body - The parsed JSON body
 * @param now - The current time, in ms since 1970
 * @returns The samples, or an error code saying what is wrong
 */
export const parseSleepBody = (body: unknown, now: number): SleepSample[] | ShortcutBodyError => {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        return { error: 'body-not-an-object', received: body };
    }
    const raw = body as { start?: unknown; end?: unknown; kind?: unknown };
    const starts = readList(raw.start);
    const ends = readList(raw.end);
    const kinds = readList(raw.kind);
    if (starts.length === 0) return { error: 'start-invalid', received: raw.start ?? null };
    if (starts.length !== ends.length) return { error: 'starts-and-ends-differ', received: { start: starts.length, end: ends.length } };
    if (kinds.length > 0 && kinds.length !== starts.length) return { error: 'starts-and-kinds-differ', received: { start: starts.length, kind: kinds.length } };
    if (starts.length > MAX_SAMPLES) return { error: 'too-many-samples', received: starts.length };

    const samples: SleepSample[] = [];
    for (const [index, startValue] of starts.entries()) {
        const start = readMoment(startValue);
        if (!start) return { error: 'start-invalid', received: startValue };
        const end = readMoment(ends[index]);
        if (!end || end.ms < start.ms || end.ms - start.ms > DAY_MS || end.ms > now + DAY_MS) return { error: 'end-invalid', received: ends[index] };
        samples.push({ start, end, ...(kinds.length > 0 ? { kind: String(kinds[index]) } : {}) });
    }
    return samples;
};

// Stores nights in place of the days' older ones, where the condition allows it. "WHERE true" keeps SQLite
// from reading ON CONFLICT as part of a join. Gives how many rows changed.
const storeNights = async (db: D1Database, user: string, nights: readonly MergedNight[], condition: string): Promise<number> => {
    const result = await db
        .prepare(`INSERT INTO health_sleep (user, day, asleep, awake, minutes, span, received_at)
            SELECT ?, json_extract(value, '$.date'), json_extract(value, '$.asleep'), json_extract(value, '$.awake'),
                json_extract(value, '$.minutes'), json_extract(value, '$.span'), ? FROM json_each(?) WHERE true
            ON CONFLICT (user, day) DO UPDATE SET asleep = excluded.asleep, awake = excluded.awake,
                minutes = excluded.minutes, span = excluded.span, received_at = excluded.received_at
            WHERE ${condition}`)
        .bind(user, new Date().toISOString(), JSON.stringify(nights))
        .run();
    return result.meta.changes;
};

const IS_ANOTHER_NIGHT = `health_sleep.asleep <> excluded.asleep OR health_sleep.awake <> excluded.awake
    OR health_sleep.minutes IS NOT excluded.minutes`;
const IS_LONGER = 'excluded.span > health_sleep.span';

/**
 * Puts the samples the Shortcut sent together to nights and stores them, each in place of the day's older one.
 * The oldest night may be cut off where the seven days begin, so it only replaces a shorter one.
 * @param request - The incoming request
 * @param env - The function's environment
 * @returns 201 when a night is new, 200 when all were there already, 400 for a bad body, 401 for a bad key
 */
export const receiveHealthSleep = async (request: Request, env: ServerEnv): Promise<Response> => {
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
    const samples = parseSleepBody(body, Date.now());
    if ('error' in samples) return json(HTTP.badRequest, samples);

    const nights = mergeSleepSamples(samples);
    const changes = await storeNights(env.DB, user, nights.slice(0, 1), IS_LONGER)
        + await storeNights(env.DB, user, nights.slice(1), IS_ANOTHER_NIGHT);
    return json(changes > 0 ? HTTP.created : HTTP.ok, { stored: changes > 0, nights });
};

/**
 * Lists the nights of the signed-in user, the newest first.
 * @param request - The incoming request
 * @param env - The function's environment
 * @param fetchKeys - Where the Access public keys come from; replaced in tests
 * @returns 200 with `{ nights }`, 401 without a login, 503 before the setup
 */
export const listImportedSleep = async (request: Request, env: ServerEnv, fetchKeys?: KeyFetcher): Promise<Response> => {
    if (!env.DB || !env.ACCESS_AUD || !env.ACCESS_TEAM_DOMAIN) return notConfigured();
    const user = await accessUser(request, env, fetchKeys);
    if (!user) return json(HTTP.unauthorized, { error: 'not-signed-in' });

    await ensureSchema(env.DB);
    const { results } = await env.DB
        .prepare('SELECT day AS date, asleep, awake, minutes FROM health_sleep WHERE user = ? ORDER BY day DESC LIMIT ?')
        .bind(user, MAX_NIGHTS)
        .all<Omit<HealthSleepNight, 'minutes'> & { minutes: number | null }>();
    const nights: HealthSleepNight[] = results.map(({ minutes, ...night }) => (minutes === null ? night : { ...night, minutes }));
    return json(HTTP.ok, { nights });
};
