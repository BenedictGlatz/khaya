/**
 * /api/sync, behind the Access login: each device pulls the records of the
 * signed-in user's data that changed since its cursor, and pushes its own
 * changes (ADR 0013, ADR 0016). Newer wins per record; a removed record is
 * kept with value null, so every device removes it.
 */
import { accessUser } from './accessAuth';
import type { KeyFetcher } from './accessAuth';
import type { ServerEnv } from './env';
import { HTTP, json, notConfigured } from './http';
import { ensureSchema } from './schema';

/** One record as a device sends it. */
export interface SyncRecordIn {
    /** The stored entry's key, such as `@fit_fuel_ingredients`. */
    key: string;
    /** The part of the entry: an item id, a map key, or '' for the whole entry. */
    part: string;
    /** The record's stored text, or null for a removed record. */
    value: string | null;
    /** When the change was made, in milliseconds since 1970. */
    updatedAt: number;
}

/** One record as the server returns it: with its place in the user's change order. */
export interface SyncRecordOut extends SyncRecordIn {
    seq: number;
}

// Every key of the app's data starts with this; anything else is not user data.
const DATA_KEY_PREFIX = '@fit_fuel_';
const MAX_KEY_LENGTH = 200;
const MAX_PART_LENGTH = 200;
/** Records per push; the app sends larger change sets in several pushes. */
export const MAX_PUSH_RECORDS = 500;
/** Bytes of one push's body. */
export const MAX_PUSH_BYTES = 1_000_000;
/** Records per pull; `more` says when there are further ones. */
export const PULL_PAGE_SIZE = 500;

type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const isRecordIn = (value: unknown): value is SyncRecordIn => {
    if (typeof value !== 'object' || value === null) return false;
    const record = value as Record<string, unknown>;
    return typeof record.key === 'string'
        && record.key.startsWith(DATA_KEY_PREFIX)
        && record.key.length <= MAX_KEY_LENGTH
        && typeof record.part === 'string'
        && record.part.length <= MAX_PART_LENGTH
        && (typeof record.value === 'string' || record.value === null)
        && typeof record.updatedAt === 'number'
        && Number.isSafeInteger(record.updatedAt)
        && record.updatedAt > 0;
};

/**
 * Checks a push's body: a list of well-formed records, each record at most once.
 * @param body - The parsed JSON body
 * @returns The records, or the reason they are refused
 */
export const parsePushBody = (body: unknown): Parsed<SyncRecordIn[]> => {
    if (typeof body !== 'object' || body === null || !Array.isArray((body as { records?: unknown }).records)) {
        return { ok: false, error: 'records-missing' };
    }
    const records = (body as { records: unknown[] }).records;
    if (records.length > MAX_PUSH_RECORDS) return { ok: false, error: 'too-many-records' };
    const seen = new Set<string>();
    for (const record of records) {
        if (!isRecordIn(record)) return { ok: false, error: 'record-invalid' };
        const id = JSON.stringify([record.key, record.part]);
        if (seen.has(id)) return { ok: false, error: 'record-twice' };
        seen.add(id);
    }
    return { ok: true, value: records as SyncRecordIn[] };
};

/**
 * The records of a user that changed after a cursor, oldest change first.
 * @param db - The D1 database
 * @param user - The signed-in user
 * @param since - The last seq the device has seen; 0 for everything
 * @returns The records, the new cursor, and whether more are waiting
 */
export const pullRecords = async (
    db: D1Database,
    user: string,
    since: number,
): Promise<{ records: SyncRecordOut[]; cursor: number; more: boolean }> => {
    const { results } = await db
        .prepare(`SELECT data_key AS key, part, value, updated_at AS updatedAt, seq
            FROM sync_records WHERE user = ? AND seq > ? ORDER BY seq LIMIT ?`)
        .bind(user, since, PULL_PAGE_SIZE + 1)
        .all<SyncRecordOut>();
    const more = results.length > PULL_PAGE_SIZE;
    const records = more ? results.slice(0, PULL_PAGE_SIZE) : results;
    const last = records[records.length - 1];
    return { records, cursor: last ? last.seq : since, more };
};

/**
 * Stores a device's changes. Each record replaces the stored one unless that
 * is newer; the newer stored versions come back so the device can take them.
 * Three statements for any number of records: the free plan allows 50 per call.
 * @param db - The D1 database
 * @param user - The signed-in user
 * @param records - The device's changed records, each at most once
 * @returns The stored versions that won over the device's
 */
export const pushRecords = async (db: D1Database, user: string, records: SyncRecordIn[]): Promise<SyncRecordOut[]> => {
    if (records.length === 0) return [];
    const recordsJson = JSON.stringify(records);

    // Reserve one seq per record: the counter moves on by the number of records.
    const counter = await db
        .prepare(`INSERT INTO sync_counters (user, seq) VALUES (?1, ?2)
            ON CONFLICT (user) DO UPDATE SET seq = seq + ?2 RETURNING seq`)
        .bind(user, records.length)
        .first<{ seq: number }>();
    const firstSeq = (counter?.seq ?? records.length) - records.length + 1;

    // All records in one upsert; `WHERE true` lets SQLite read ON CONFLICT after a SELECT.
    await db
        .prepare(`INSERT INTO sync_records (user, data_key, part, value, updated_at, seq)
            SELECT ?1, json_extract(j.value, '$.key'), json_extract(j.value, '$.part'),
                json_extract(j.value, '$.value'), json_extract(j.value, '$.updatedAt'), ?2 + j.key
            FROM json_each(?3) AS j WHERE true
            ON CONFLICT (user, data_key, part) DO UPDATE SET
                value = excluded.value, updated_at = excluded.updated_at, seq = excluded.seq
            WHERE excluded.updated_at >= sync_records.updated_at`)
        .bind(user, firstSeq, recordsJson)
        .run();

    // The stored versions that were newer and stayed.
    const { results } = await db
        .prepare(`SELECT r.data_key AS key, r.part, r.value, r.updated_at AS updatedAt, r.seq
            FROM sync_records AS r JOIN json_each(?2) AS j
                ON r.data_key = json_extract(j.value, '$.key') AND r.part = json_extract(j.value, '$.part')
            WHERE r.user = ?1 AND r.updated_at > json_extract(j.value, '$.updatedAt')`)
        .bind(user, recordsJson)
        .all<SyncRecordOut>();
    return results;
};

/** A record as the server has it, with what a careful change of it goes by. */
export interface StoredRecord {
    value: string | null;
    updatedAt: number;
    seq: number;
}

/**
 * One stored record.
 * @param db - The D1 database
 * @param user - The signed-in user
 * @param key - The entry's key
 * @param part - The part of the entry
 * @returns The record, also a removed one, or null when there never was one
 */
export const readRecord = (db: D1Database, user: string, key: string, part: string): Promise<StoredRecord | null> =>
    db.prepare('SELECT value, updated_at AS updatedAt, seq FROM sync_records WHERE user = ? AND data_key = ? AND part = ?')
        .bind(user, key, part)
        .first<StoredRecord>();

/**
 * Stores one record only if it is still the version it was worked out from (ADR 0080), so what a
 * device pushed in between is never written over.
 * @param db - The D1 database
 * @param user - The signed-in user
 * @param record - The new version
 * @param before - The version it was worked out from, or null when there was none
 * @returns False when the record changed meanwhile; nothing is stored then
 */
export const replaceRecord = async (db: D1Database, user: string, record: SyncRecordIn, before: StoredRecord | null): Promise<boolean> => {
    // A batch is one transaction: no device can pull past the new seq before the record is there.
    const [, written] = await db.batch([
        db.prepare('INSERT INTO sync_counters (user, seq) VALUES (?1, 1) ON CONFLICT (user) DO UPDATE SET seq = seq + 1 RETURNING seq').bind(user),
        db.prepare(`INSERT INTO sync_records (user, data_key, part, value, updated_at, seq)
            SELECT ?1, ?2, ?3, ?4, ?5, seq FROM sync_counters WHERE user = ?1
            ON CONFLICT (user, data_key, part) DO UPDATE SET
                value = excluded.value, updated_at = excluded.updated_at, seq = excluded.seq
            WHERE sync_records.seq = ?6
            RETURNING seq`).bind(user, record.key, record.part, record.value, record.updatedAt, before?.seq ?? null),
    ]);
    return (written?.results.length ?? 0) > 0;
};

/**
 * The checks every call on the user's records starts with (/api/sync, /api/mcp):
 * set up, and signed in.
 * @param request - The incoming request
 * @param env - The function's environment
 * @param fetchKeys - Where the Access public keys come from; replaced in tests
 * @returns The database and the user, or the response to give instead (503 or 401)
 */
export const signedInUser = async (
    request: Request,
    env: ServerEnv,
    fetchKeys?: KeyFetcher,
): Promise<{ db: D1Database; user: string } | Response> => {
    if (!env.DB || !env.ACCESS_AUD || !env.ACCESS_TEAM_DOMAIN) return notConfigured();
    const user = await accessUser(request, env, fetchKeys);
    if (!user) return json(HTTP.unauthorized, { error: 'not-signed-in' });
    await ensureSchema(env.DB);
    return { db: env.DB, user };
};

/**
 * GET /api/sync?since=<cursor>: the user's records changed after the cursor.
 * @param request - The incoming request
 * @param env - The function's environment
 * @param fetchKeys - Where the Access public keys come from; replaced in tests
 * @returns 200 with `{ user, records, cursor, more }`; 400, 401 or 503 otherwise
 */
export const handleSyncPull = async (request: Request, env: ServerEnv, fetchKeys?: KeyFetcher): Promise<Response> => {
    const session = await signedInUser(request, env, fetchKeys);
    if (session instanceof Response) return session;

    const sinceText = new URL(request.url).searchParams.get('since') ?? '0';
    const since = Number(sinceText);
    if (!/^\d+$/.test(sinceText) || !Number.isSafeInteger(since)) {
        return json(HTTP.badRequest, { error: 'since-invalid' });
    }
    const page = await pullRecords(session.db, session.user, since);
    return json(HTTP.ok, { user: session.user, ...page });
};

/**
 * POST /api/sync with `{ records }`: stores the device's changes.
 * @param request - The incoming request
 * @param env - The function's environment
 * @param fetchKeys - Where the Access public keys come from; replaced in tests
 * @returns 200 with `{ user, rejected }`, the stored versions that were newer; 400, 401, 413 or 503 otherwise
 */
export const handleSyncPush = async (request: Request, env: ServerEnv, fetchKeys?: KeyFetcher): Promise<Response> => {
    const session = await signedInUser(request, env, fetchKeys);
    if (session instanceof Response) return session;

    const text = await request.text();
    if (text.length > MAX_PUSH_BYTES) return json(HTTP.payloadTooLarge, { error: 'too-large' });
    let body: unknown;
    try {
        body = JSON.parse(text);
    } catch {
        return json(HTTP.badRequest, { error: 'not-json' });
    }
    const parsed = parsePushBody(body);
    if (!parsed.ok) return json(HTTP.badRequest, { error: parsed.error });

    const rejected = await pushRecords(session.db, session.user, parsed.value);
    return json(HTTP.ok, { user: session.user, rejected });
};
