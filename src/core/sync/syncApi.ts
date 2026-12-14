/**
 * The two calls to the sync server (`server/sync.ts`): pull a page of the
 * account's changed records, push the device's changes. Besides the weight
 * import, the app's only network calls (ADR 0013). They never throw; a
 * failed call says why.
 */
import type { RemoteRecord, SyncProblem } from './syncTypes';

const SYNC_PATH = '/api/sync';
const STATUS_UNAUTHORIZED = 401;
const STATUS_NOT_CONFIGURED = 503;

/** A call's result: its answer, or why there is none. */
export type ApiResult<T> = { ok: true; value: T } | { ok: false; problem: SyncProblem };

/** One page of a pull. */
export interface PullPage {
    user: string;
    records: RemoteRecord[];
    cursor: number;
    more: boolean;
}

/** What a push answers. */
export interface PushAnswer {
    user: string;
    /** The server's versions of pushed records that were newer and stayed. */
    rejected: RemoteRecord[];
}

const isRemoteRecord = (value: unknown): value is RemoteRecord => {
    if (typeof value !== 'object' || value === null) return false;
    const record = value as Record<string, unknown>;
    return typeof record.key === 'string' && typeof record.part === 'string'
        && (typeof record.value === 'string' || record.value === null)
        && typeof record.updatedAt === 'number';
};

const toRecords = (value: unknown): RemoteRecord[] | null =>
    (Array.isArray(value) && value.every(isRemoteRecord) ? value : null);

// Sends one request and reads its JSON, or names the problem.
const call = async (request: () => Promise<Response>): Promise<ApiResult<Record<string, unknown>>> => {
    let response: Response;
    try {
        response = await request();
    } catch {
        return { ok: false, problem: 'offline' };
    }
    // An expired Access login answers with a redirect to its sign-in page.
    if (response.type === 'opaqueredirect' || response.status === STATUS_UNAUTHORIZED) {
        return { ok: false, problem: 'signed-out' };
    }
    if (response.status === STATUS_NOT_CONFIGURED) return { ok: false, problem: 'not-configured' };
    if (!response.ok) return { ok: false, problem: 'failed' };
    try {
        const body: unknown = await response.json();
        return typeof body === 'object' && body !== null
            ? { ok: true, value: body as Record<string, unknown> }
            : { ok: false, problem: 'failed' };
    } catch {
        // Not JSON: most likely the login page served in place of the answer.
        return { ok: false, problem: 'signed-out' };
    }
};

// Same-origin, never from a cache, and a login redirect is reported instead of followed.
const OPTIONS: RequestInit = { credentials: 'same-origin', cache: 'no-store', redirect: 'manual' };

/**
 * Pulls the account's records changed after a cursor.
 * @param since - The last change number this device has; 0 for everything
 * @returns One page; `more` says whether to pull again from its cursor
 */
export const pullPage = async (since: number): Promise<ApiResult<PullPage>> => {
    const result = await call(() => fetch(`${SYNC_PATH}?since=${since}`, { ...OPTIONS, headers: { Accept: 'application/json' } }));
    if (!result.ok) return result;
    const { user, cursor, more } = result.value;
    const records = toRecords(result.value.records);
    if (typeof user !== 'string' || typeof cursor !== 'number' || typeof more !== 'boolean' || !records) {
        return { ok: false, problem: 'failed' };
    }
    return { ok: true, value: { user, records, cursor, more } };
};

/**
 * Pushes the device's changed records.
 * @param records - At most a few hundred records, each at most once
 * @returns The account and the server's newer versions that stayed
 */
export const pushRecords = async (records: RemoteRecord[]): Promise<ApiResult<PushAnswer>> => {
    const result = await call(() => fetch(SYNC_PATH, {
        ...OPTIONS,
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ records }),
    }));
    if (!result.ok) return result;
    const { user } = result.value;
    const rejected = toRecords(result.value.rejected);
    if (typeof user !== 'string' || !rejected) return { ok: false, problem: 'failed' };
    return { ok: true, value: { user, rejected } };
};
