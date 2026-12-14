/**
 * What the sync remembers on the device between runs: who it last synced
 * with, how far it has pulled, which local changes still wait for the
 * server, and the shadow copy of the records as last synced (ADR 0016).
 *
 * Stored under keys outside the app's data keys (`@fit_fuel_…`), so a backup
 * does not carry them and Clear all data does not remove them.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const STATE_KEY = '@fitfuel_sync_state';
const SHADOW_KEY = '@fitfuel_sync_shadow';

/** The sync's bookkeeping. */
export interface SyncState {
    /** The account last synced with, or null before the first sync. */
    user: string | null;
    /** The last change number pulled from the server. */
    cursor: number;
    /** Record id → when this device first noticed its change, for changes not on the server yet. */
    pending: Record<string, number>;
    /** When the last sync finished, or null. */
    lastSyncAt: number | null;
}

const EMPTY_STATE: SyncState = { user: null, cursor: 0, pending: {}, lastSyncAt: null };

const isState = (value: unknown): value is SyncState => {
    if (typeof value !== 'object' || value === null) return false;
    const state = value as Record<string, unknown>;
    return (state.user === null || typeof state.user === 'string')
        && typeof state.cursor === 'number'
        && typeof state.pending === 'object' && state.pending !== null
        && (state.lastSyncAt === null || typeof state.lastSyncAt === 'number');
};

const readJson = async (key: string): Promise<unknown> => {
    const text = await AsyncStorage.getItem(key);
    if (text === null) return null;
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
};

/**
 * Reads the sync's bookkeeping; a fresh one when there is none or it is unreadable.
 * @returns The state
 */
export const loadSyncState = async (): Promise<SyncState> => {
    const stored = await readJson(STATE_KEY);
    return isState(stored) ? { ...stored, pending: { ...stored.pending } } : { ...EMPTY_STATE, pending: {} };
};

/**
 * Stores the sync's bookkeeping.
 * @param state - The state to keep
 */
export const saveSyncState = async (state: SyncState): Promise<void> => {
    await AsyncStorage.setItem(STATE_KEY, JSON.stringify(state));
};

/**
 * Reads the records as they were at the last sync.
 * @returns Record id → text; empty before the first sync
 */
export const loadShadow = async (): Promise<Map<string, string>> => {
    const stored = await readJson(SHADOW_KEY);
    const shadow = new Map<string, string>();
    if (typeof stored === 'object' && stored !== null) {
        for (const [id, value] of Object.entries(stored)) {
            if (typeof value === 'string') shadow.set(id, value);
        }
    }
    return shadow;
};

/**
 * Stores the records as they are after a sync.
 * @param shadow - Record id → text
 */
export const saveShadow = async (shadow: ReadonlyMap<string, string>): Promise<void> => {
    await AsyncStorage.setItem(SHADOW_KEY, JSON.stringify(Object.fromEntries(shadow)));
};
