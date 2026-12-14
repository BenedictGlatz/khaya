import { useSyncExternalStore } from 'react';
import { getSyncSnapshot, subscribeSync } from '@core/sync';
import type { SyncSnapshot } from '@core/sync';

/**
 * Where the cloud sync stands, kept current: the component renders again
 * whenever the status or the number of unsaved changes moves.
 * @returns The sync's snapshot
 */
export const useSyncSnapshot = (): SyncSnapshot => useSyncExternalStore(subscribeSync, getSyncSnapshot);
