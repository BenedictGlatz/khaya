/**
 * The cloud sync in the web app (ADR 0013, ADR 0016): runs {@link runSync}
 * when the app opens, when it comes back to the front, when the network
 * returns, shortly after a local change (it looks every few seconds), and
 * every half minute while the app is open, to pull changes made elsewhere.
 * Screens learn about pulled data through {@link onSyncedDataChange}; the
 * settings read {@link getSyncSnapshot}. Native is cloudSync.ts.
 */
import { AppState } from 'react-native';
import { applyDataEntries, exportAllData, keepDayTargets, keepEatenMeals } from '@core/storage';
import { SYNC_CHECK_INTERVAL_MS, SYNC_PULL_INTERVAL_MS, SYNC_RETRY_AFTER_PROBLEM_MS } from '@core/constants';
import { createLogger } from '@core/logger';
import { pullPage, pushRecords } from './syncApi';
import { noticeLocalChanges, runSync } from './syncEngine';
import type { SyncDeps } from './syncEngine';
import { loadShadow, loadSyncState, saveShadow, saveSyncState } from './syncState';
import type { SyncOutcome, SyncSnapshot } from './syncTypes';

const logger = createLogger('cloudSync');

/** What a screen learns when the sync changed the data on this device. */
export interface SyncedDataChange {
    /** True when the account's data replaced everything on this device. */
    replaced: boolean;
}

const deps: SyncDeps = {
    readEntries: async () => {
        const contents = await exportAllData();
        return contents?.platform === 'web' ? contents.entries : null;
    },
    writeEntries: applyDataEntries,
    loadState: loadSyncState,
    saveState: saveSyncState,
    loadShadow,
    saveShadow,
    pull: pullPage,
    push: pushRecords,
    now: () => Date.now(),
};

let snapshot: SyncSnapshot = { status: 'idle', pendingChanges: 0, lastSyncAt: null, user: null };
const snapshotListeners = new Set<() => void>();
const dataListeners = new Set<(change: SyncedDataChange) => void>();
let running: Promise<void> | null = null;
let runAgain = false;
let lastProblemAt = 0;
// Whether the eaten meals were gone through since the app opened.
let eatenMealsKept = false;

const setSnapshot = (next: Partial<SyncSnapshot>): void => {
    snapshot = { ...snapshot, ...next };
    for (const listener of snapshotListeners) listener();
};

/**
 * Follows the sync's snapshot, as React's useSyncExternalStore wants it.
 * @param listener - Called after every change of the snapshot
 * @returns A function that stops following
 */
export const subscribeSync = (listener: () => void): (() => void) => {
    snapshotListeners.add(listener);
    return () => snapshotListeners.delete(listener);
};

/**
 * Where the sync stands now. The same object until something changes.
 * @returns The snapshot
 */
export const getSyncSnapshot = (): SyncSnapshot => snapshot;

/**
 * Tells when a sync changed the data on this device, so what is on screen can reload.
 * @param listener - Called after pulled data was written
 * @returns A function that stops telling
 */
export const onSyncedDataChange = (listener: (change: SyncedDataChange) => void): (() => void) => {
    dataListeners.add(listener);
    return () => dataListeners.delete(listener);
};

// Keeps the targets the days had (ADR 0058), and gives meals eaten before there
// were records theirs (ADR 0055), these once after the app opened and whenever
// other data came in. Only after a sync, so a device
// that was away does not write to days that changed elsewhere meanwhile.
const keepRecordsAfter = async (outcome: SyncOutcome): Promise<void> => {
    const isUpToDate = outcome.status === 'synced' || outcome.status === 'not-configured';
    if (!isUpToDate) return;
    await keepDayTargets();
    if (eatenMealsKept && !(outcome.status === 'synced' && outcome.changedLocally)) return;
    eatenMealsKept = await keepEatenMeals();
};

const report = async (outcome: SyncOutcome): Promise<void> => {
    const state = await loadSyncState();
    const pendingChanges = Object.keys(state.pending).length;
    if (outcome.status === 'synced') {
        lastProblemAt = 0;
        setSnapshot({ status: 'synced', pendingChanges, lastSyncAt: state.lastSyncAt, user: outcome.user });
        if (outcome.changedLocally) {
            for (const listener of dataListeners) listener({ replaced: outcome.replaced });
        }
    } else if (outcome.status === 'needs-decision') {
        setSnapshot({ status: 'needs-decision', pendingChanges, user: outcome.user });
    } else {
        lastProblemAt = Date.now();
        setSnapshot({ status: outcome.status, pendingChanges });
    }
};

/**
 * Runs a sync now. A call while one runs waits for it and runs once more after it.
 * @param options - Pass `replaceDeviceData` once the user agreed to take the account's data
 * @param options.replaceDeviceData - See above
 * @returns When the sync has finished; it never fails, the snapshot says how it went
 */
export const syncNow = async (options: { replaceDeviceData?: boolean } = {}): Promise<void> => {
    if (running) {
        runAgain = true;
        return running;
    }
    running = (async () => {
        do {
            runAgain = false;
            setSnapshot({ status: 'syncing' });
            try {
                const outcome = await runSync(deps, options);
                await keepRecordsAfter(outcome);
                await report(outcome);
            } catch (error) {
                logger.error('Sync failed:', error);
                lastProblemAt = Date.now();
                setSnapshot({ status: 'failed' });
            }
        } while (runAgain);
    })();
    try {
        await running;
    } finally {
        running = null;
    }
};

/**
 * Lets the screens reload after data was changed past them, as by an undo.
 */
export const announceDataChange = (): void => {
    for (const listener of dataListeners) listener({ replaced: false });
};

/**
 * Takes the account's data in place of this device's, after the user agreed
 * (the first sync on a device that has data of its own).
 * @returns When done
 */
export const replaceDeviceDataWithAccount = (): Promise<void> => syncNow({ replaceDeviceData: true });

// The periodic look: notices local changes, and syncs when some wait for the
// server or the last pull is a while ago (so Claude's changes arrive while the
// app stays open), unless the sync waits for the user or a recent run failed.
const check = async (): Promise<void> => {
    if (running || typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    const pendingChanges = await noticeLocalChanges(deps);
    if (pendingChanges === null) return;
    if (pendingChanges !== snapshot.pendingChanges) setSnapshot({ pendingChanges });
    const waiting = snapshot.status === 'needs-decision' || snapshot.status === 'not-configured';
    const recentlyFailed = lastProblemAt > 0 && Date.now() - lastProblemAt < SYNC_RETRY_AFTER_PROBLEM_MS;
    const pullDue = snapshot.lastSyncAt !== null && Date.now() - snapshot.lastSyncAt >= SYNC_PULL_INTERVAL_MS;
    if ((pendingChanges > 0 || pullDue) && !waiting && !recentlyFailed) await syncNow();
};

/**
 * Starts the sync: once now, then on every return to the app, when the network
 * returns, and every few seconds a look for local changes and whether a pull is due.
 * @returns A function that stops it
 */
export const startCloudSync = (): (() => void) => {
    void loadSyncState().then(state => setSnapshot({
        lastSyncAt: state.lastSyncAt,
        pendingChanges: Object.keys(state.pending).length,
        user: state.user,
    }));
    void syncNow();

    const appState = AppState.addEventListener('change', next => {
        if (next === 'active') void syncNow();
    });
    const handleOnline = (): void => { void syncNow(); };
    window.addEventListener('online', handleOnline);
    const timer = setInterval(() => { void check(); }, SYNC_CHECK_INTERVAL_MS);

    return () => {
        appState.remove();
        window.removeEventListener('online', handleOnline);
        clearInterval(timer);
    };
};
