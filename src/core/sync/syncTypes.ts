/**
 * The shapes the cloud sync passes around (ADR 0013, ADR 0016). Shared by the
 * web module and its native stand-in, so both offer the same API.
 */

/** One record as the server knows it. */
export interface RemoteRecord {
    /** The stored entry's key, such as `@fit_fuel_ingredients`. */
    key: string;
    /** The part of the entry: an item id, a map key, or '' for the whole entry. */
    part: string;
    /** The record's stored text, or null for a removed record. */
    value: string | null;
    /** When the change was made, in milliseconds since 1970. */
    updatedAt: number;
}

/** Why a sync could not finish. */
export type SyncProblem =
    /** No network, or the server could not be reached. */
    | 'offline'
    /** The Access login ran out: the app must be reloaded to sign in again. */
    | 'signed-out'
    /** The server has no database yet. */
    | 'not-configured'
    /** Anything else: an unexpected answer, or the device storage failed. */
    | 'failed';

/** Where the sync stands, for the settings screen and the app's reactions. */
export type SyncStatus =
    /** Not started yet. */
    | 'idle'
    | 'syncing'
    | 'synced'
    /** The account already has data and the device too: waiting for the user to choose. */
    | 'needs-decision'
    /** iOS and Android: the native app stays local-only (ADR 0016). */
    | 'unsupported'
    | SyncProblem;

/** A snapshot of the sync, as the UI reads it. */
export interface SyncSnapshot {
    status: SyncStatus;
    /** Local changes not on the server yet. */
    pendingChanges: number;
    /** When the last sync finished, in milliseconds since 1970, or null. */
    lastSyncAt: number | null;
    /** The signed-in account's e-mail, once known. */
    user: string | null;
}

/** What one sync run did. */
export type SyncOutcome =
    | {
        status: 'synced';
        /** Whether data on this device changed (pulled from the account), so screens must reload. */
        changedLocally: boolean;
        /** Whether the device's data was replaced by the account's on a first sync. */
        replaced: boolean;
        user: string;
    }
    | { status: 'needs-decision'; user: string }
    | { status: SyncProblem };
