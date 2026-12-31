/**
 * One run of the cloud sync (ADR 0013, ADR 0016): notice the device's
 * changes, pull the account's, push the device's. Everything it touches comes
 * in through {@link SyncDeps}, so the tests drive it with fakes.
 *
 * The rules:
 * - A record that differs from the shadow copy (the state at the last sync)
 *   is a local change, dated when a run first noticed it.
 * - Pulled records replace local ones unless the local change is newer. A day's tracking data is
 *   merged instead when both sides changed it (ADR 0081, `mergeDay.ts`).
 * - Pushed records replace the server's unless the server's is newer; then
 *   the server's comes back and replaces the local one.
 * - First sync with an account: an empty account receives the device's data;
 *   an account with data replaces the device's, once the user has agreed
 *   (`needs-decision` until then) if the device has data of its own.
 */
import { changedRecordIds, entriesToRecords, recordId, recordsToEntries, splitRecordId } from './records';
import { mergeRecord } from './mergeDay';
import type { ApiResult, PullPage, PushAnswer } from './syncApi';
import type { SyncState } from './syncState';
import type { RemoteRecord, SyncOutcome } from './syncTypes';

/** Everything a sync run reads, writes and calls. */
export interface SyncDeps {
    /** The device's data entries (key → stored text), or null when they cannot be read. */
    readEntries: () => Promise<Record<string, string> | null>;
    /** Sets (text) or removes (null) data entries. */
    writeEntries: (changes: Record<string, string | null>) => Promise<boolean>;
    loadState: () => Promise<SyncState>;
    saveState: (state: SyncState) => Promise<void>;
    loadShadow: () => Promise<Map<string, string>>;
    saveShadow: (shadow: ReadonlyMap<string, string>) => Promise<void>;
    pull: (since: number) => Promise<ApiResult<PullPage>>;
    push: (records: RemoteRecord[]) => Promise<ApiResult<PushAnswer>>;
    /** The time in milliseconds since 1970. */
    now: () => number;
}

/** Records per push, well below the server's limit of 500. */
export const PUSH_BATCH_RECORDS = 100;
/** Bytes of record text per push, well below the server's limit of 1 MB. */
export const PUSH_BATCH_BYTES = 400_000;

// Marks the records that differ from the shadow copy as changed, keeping the
// time a change was first noticed; a change undone again is no longer one.
const notice = (current: ReadonlyMap<string, string>, shadow: ReadonlyMap<string, string>, state: SyncState, now: number): void => {
    const changed = new Set(changedRecordIds(current, shadow));
    for (const id of Object.keys(state.pending)) {
        if (!changed.has(id)) delete state.pending[id];
    }
    for (const id of changed) {
        state.pending[id] ??= now;
    }
};

/**
 * Notices the device's changes without calling the server: cheap enough to run
 * every few seconds, so each change is dated close to when it was made.
 * @param deps - Storage access
 * @returns How many changes wait for the server, or null when the data cannot be read
 */
export const noticeLocalChanges = async (deps: SyncDeps): Promise<number | null> => {
    const entries = await deps.readEntries();
    if (!entries) return null;
    const state = await deps.loadState();
    notice(entriesToRecords(entries), await deps.loadShadow(), state, deps.now());
    await deps.saveState(state);
    return Object.keys(state.pending).length;
};

// Pulls every page after a cursor.
const pullAll = async (deps: SyncDeps, since: number): Promise<ApiResult<{ user: string; records: RemoteRecord[]; cursor: number }>> => {
    const records: RemoteRecord[] = [];
    let cursor = since;
    let user = '';
    for (;;) {
        const page = await deps.pull(cursor);
        if (!page.ok) return page;
        records.push(...page.value.records);
        user = page.value.user;
        // A page that does not move the cursor on would repeat forever.
        const moved = page.value.cursor > cursor;
        cursor = page.value.cursor;
        if (!page.value.more || !moved) break;
    }
    return { ok: true, value: { user, records, cursor } };
};

// Splits the pending records into pushes the server accepts.
const batches = (records: RemoteRecord[]): RemoteRecord[][] => {
    const result: RemoteRecord[][] = [];
    let batch: RemoteRecord[] = [];
    let bytes = 0;
    for (const record of records) {
        const size = (record.value?.length ?? 0) + record.key.length + record.part.length;
        if (batch.length > 0 && (batch.length >= PUSH_BATCH_RECORDS || bytes + size > PUSH_BATCH_BYTES)) {
            result.push(batch);
            batch = [];
            bytes = 0;
        }
        batch.push(record);
        bytes += size;
    }
    if (batch.length > 0) result.push(batch);
    return result;
};

/**
 * Takes the account's records, unless the device's own change of a record is
 * newer; a day both sides changed is merged and stays pending, so the account
 * gets the merged one. Updates `current`, `shadow` and `state` in place.
 * @param remote - The account's records
 * @param current - The device's records, updated in place
 * @param shadow - The records as last synced, updated in place
 * @param state - The bookkeeping; taken records are no longer pending
 * @returns Record id → new text (null: removed), for the records whose content changed
 */
const applyRemote = (
    remote: readonly RemoteRecord[],
    current: Map<string, string>,
    shadow: Map<string, string>,
    state: SyncState,
): Map<string, string | null> => {
    const changes = new Map<string, string | null>();
    for (const record of remote) {
        const id = recordId(record.key, record.part);
        const localChange = state.pending[id];
        const isLocalNewer = localChange !== undefined && localChange > record.updatedAt;
        const merged = localChange !== undefined && record.value !== null
            ? mergeRecord(record.key, { base: shadow.get(id), local: current.get(id), remote: record.value }, isLocalNewer)
            : null;
        if (merged !== null && record.value !== null && merged !== record.value) {
            shadow.set(id, record.value);
            // Newer than the account's version, which already is part of it.
            state.pending[id] = Math.max(localChange ?? 0, record.updatedAt + 1);
            if (current.get(id) !== merged) {
                current.set(id, merged);
                changes.set(id, merged);
            }
            continue;
        }
        if (merged === null && isLocalNewer) continue;

        if (record.value === null) {
            shadow.delete(id);
            if (current.has(id)) {
                current.delete(id);
                changes.set(id, null);
            }
        } else {
            shadow.set(id, record.value);
            if (current.get(id) !== record.value) {
                current.set(id, record.value);
                changes.set(id, record.value);
            }
        }
        delete state.pending[id];
    }
    return changes;
};

/**
 * Writes pulled changes to the device. The entries are read again first and
 * only the pulled records laid over them, so an edit saved while the sync
 * waited for the network is kept (it is noticed and pushed by the next run).
 * One made meanwhile to a pulled day is merged into it.
 * @param deps - Storage access
 * @param changes - Record id → new text, or null for a removed record
 * @param before - The device's records as this run knows them, updated in place
 * @returns False when the storage failed
 */
const writeChanges = async (
    deps: SyncDeps, changes: ReadonlyMap<string, string | null>, before: Map<string, string>,
): Promise<boolean> => {
    if (changes.size === 0) return true;
    const fresh = await deps.readEntries();
    if (!fresh) return false;
    const records = entriesToRecords(fresh);
    const touched = new Set<string>();
    for (const [id, value] of changes) {
        const { key } = splitRecordId(id);
        const stored = records.get(id);
        const isEditedMeanwhile = stored !== undefined && stored !== before.get(id);
        if (value === null) {
            records.delete(id);
            before.delete(id);
        } else {
            const merged = isEditedMeanwhile ? mergeRecord(key, { base: before.get(id), local: stored, remote: value }, true) : null;
            records.set(id, merged ?? value);
            before.set(id, value);
        }
        touched.add(key);
    }
    return deps.writeEntries(recordsToEntries(records, touched));
};

// Replaces everything on the device with the account's records.
const replaceWithAccount = async (
    deps: SyncDeps,
    current: ReadonlyMap<string, string>,
    remote: readonly RemoteRecord[],
): Promise<Map<string, string> | null> => {
    const records = new Map<string, string>();
    for (const record of remote) {
        if (record.value !== null) records.set(recordId(record.key, record.part), record.value);
    }
    const keys = new Set<string>();
    for (const id of [...current.keys(), ...records.keys()]) keys.add(splitRecordId(id).key);
    return (await deps.writeEntries(recordsToEntries(records, keys))) ? records : null;
};

/**
 * Runs one sync: notice, pull, push.
 * @param deps - Storage and server access
 * @param options - `replaceDeviceData`: the user agreed that the account's data replaces the device's
 * @param options.replaceDeviceData - See above; false unless the user chose it
 * @returns What happened
 */
export const runSync = async (deps: SyncDeps, options: { replaceDeviceData?: boolean } = {}): Promise<SyncOutcome> => {
    const entries = await deps.readEntries();
    if (!entries) return { status: 'failed' };
    const current = entriesToRecords(entries);
    // What the device's storage holds as far as this run knows, to find edits made while it runs.
    const onDevice = new Map(current);
    const shadow = await deps.loadShadow();
    const state = await deps.loadState();
    notice(current, shadow, state, deps.now());
    await deps.saveState(state);

    // Pull. Before the first sync with an account, everything it has.
    let pulled = await pullAll(deps, state.user === null ? 0 : state.cursor);
    if (!pulled.ok) return { status: pulled.problem };
    if (state.user !== null && pulled.value.user !== state.user) {
        // Signed in with another account: start over with that one.
        pulled = await pullAll(deps, 0);
        if (!pulled.ok) return { status: pulled.problem };
    }
    const { user, records: remote, cursor } = pulled.value;

    let changedLocally = false;
    let replaced = false;
    if (state.user !== user) {
        const accountHasData = remote.some(record => record.value !== null);
        if (!accountHasData) {
            // An empty account receives everything on this device.
            state.pending = {};
            const now = deps.now();
            for (const id of current.keys()) state.pending[id] = now;
            shadow.clear();
        } else {
            if (current.size > 0 && !options.replaceDeviceData) return { status: 'needs-decision', user };
            const records = await replaceWithAccount(deps, current, remote);
            if (!records) return { status: 'failed' };
            current.clear();
            shadow.clear();
            for (const [id, value] of records) {
                current.set(id, value);
                shadow.set(id, value);
            }
            state.pending = {};
            changedLocally = true;
            replaced = true;
        }
        state.user = user;
    } else {
        const changes = applyRemote(remote, current, shadow, state);
        if (!(await writeChanges(deps, changes, onDevice))) return { status: 'failed' };
        changedLocally = changes.size > 0;
    }
    state.cursor = cursor;
    await deps.saveShadow(shadow);
    await deps.saveState(state);

    // Push what is left of the device's changes.
    const toPush: RemoteRecord[] = Object.entries(state.pending).map(([id, updatedAt]) => {
        const { key, part } = splitRecordId(id);
        return { key, part, value: current.get(id) ?? null, updatedAt };
    });
    for (const batch of batches(toPush)) {
        const answer = await deps.push(batch);
        if (!answer.ok) return { status: answer.problem };
        // One the server refused stays a change of the device until its newer version is taken below.
        const refused = new Set(answer.value.rejected.map(record => recordId(record.key, record.part)));
        for (const record of batch) {
            const id = recordId(record.key, record.part);
            if (refused.has(id)) continue;
            if (record.value === null) shadow.delete(id);
            else shadow.set(id, record.value);
            delete state.pending[id];
        }
        // The server kept a newer version of some: take those.
        const changes = applyRemote(answer.value.rejected, current, shadow, state);
        if (!(await writeChanges(deps, changes, onDevice))) return { status: 'failed' };
        if (changes.size > 0) changedLocally = true;
        await deps.saveShadow(shadow);
        await deps.saveState(state);
    }

    state.lastSyncAt = deps.now();
    await deps.saveState(state);
    return { status: 'synced', changedLocally, replaced, user };
};
