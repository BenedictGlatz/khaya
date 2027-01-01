/**
 * The cloud sync on iOS and Android: there is none. The native app cannot pass
 * the Access login and stays local-only (ADR 0013, ADR 0016). Same names as
 * cloudSync.web.ts, so the app calls them without asking for the platform.
 */
import { AppState } from 'react-native';
import { keepDayTargets, keepEatenMeals } from '@core/storage';
import type { SyncSnapshot } from './syncTypes';

/** What a screen learns when the sync changed the data on this device. */
export interface SyncedDataChange {
    /** True when the account's data replaced everything on this device. */
    replaced: boolean;
}

const SNAPSHOT: SyncSnapshot = { status: 'unsupported', pendingChanges: 0, lastSyncAt: null, user: null };
const nothing = (): void => undefined;

/**
 * Follows the sync's snapshot; it never changes here.
 * @param _listener - Never called
 * @returns A function that does nothing
 */
export const subscribeSync = (_listener: () => void): (() => void) => nothing;

/**
 * Where the sync stands: unsupported.
 * @returns The snapshot
 */
export const getSyncSnapshot = (): SyncSnapshot => SNAPSHOT;

/**
 * Tells when a sync changed the data; it never does here.
 * @param _listener - Never called
 * @returns A function that does nothing
 */
export const onSyncedDataChange = (_listener: (change: SyncedDataChange) => void): (() => void) => nothing;

/**
 * Does nothing.
 * @param _options - Ignored
 * @param _options.replaceDeviceData - Ignored
 * @returns At once
 */
export const syncNow = async (_options: { replaceDeviceData?: boolean } = {}): Promise<void> => undefined;

/**
 * Does nothing: no data changes past the screens here.
 * @returns Nothing
 */
export const announceDataChange = (): void => undefined;

/**
 * Does nothing.
 * @returns At once
 */
export const replaceDeviceDataWithAccount = async (): Promise<void> => undefined;

/**
 * Syncs nothing; it only does what the web app does after a sync: gives meals eaten before there were
 * records theirs (ADR 0055), and keeps the day's targets (ADR 0058) now and whenever the app comes or goes.
 * @returns A function that stops it
 */
export const startCloudSync = (): (() => void) => {
    void keepEatenMeals();
    void keepDayTargets();
    const appState = AppState.addEventListener('change', () => { void keepDayTargets(); });
    return () => appState.remove();
};
