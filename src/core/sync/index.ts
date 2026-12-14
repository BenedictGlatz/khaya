// Metro picks cloudSync.web.ts on web and cloudSync.ts everywhere else.
export {
    getSyncSnapshot,
    onSyncedDataChange,
    replaceDeviceDataWithAccount,
    startCloudSync,
    subscribeSync,
    syncNow,
} from './cloudSync';
export type { SyncedDataChange } from './cloudSync';
export type { SyncSnapshot, SyncStatus } from './syncTypes';
export { syncAttention } from './syncAttention';
export type { SyncAttention } from './syncAttention';
