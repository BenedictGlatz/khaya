/**
 * Whether the cloud sync needs the user's attention, for the small dot on the
 * settings gear (issue #154). Most of the time it does not: a change waits a
 * few seconds and then syncs, and that is not worth showing.
 */
import type { SyncSnapshot } from './syncTypes';

/**
 * How much the sync needs the user:
 * - `action`: only the user can fix it (sign in again, or decide which data to keep)
 * - `waiting`: changes are only on this device because the last attempt failed
 * - `none`: all saved, or about to be
 */
export type SyncAttention = 'none' | 'waiting' | 'action';

/**
 * Reads the attention a sync snapshot calls for.
 * @param snapshot - Where the sync stands
 * @returns The attention level
 */
export const syncAttention = ({ status, pendingChanges }: SyncSnapshot): SyncAttention => {
    if (status === 'signed-out' || status === 'needs-decision') return 'action';
    if ((status === 'offline' || status === 'failed') && pendingChanges > 0) return 'waiting';
    return 'none';
};
