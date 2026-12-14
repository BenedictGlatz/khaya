import { syncAttention } from './syncAttention';
import type { SyncSnapshot, SyncStatus } from './syncTypes';

const snapshot = (status: SyncStatus, pendingChanges = 0): SyncSnapshot =>
    ({ status, pendingChanges, lastSyncAt: null, user: 'me@example.org' });

describe('syncAttention', () => {
    it('asks for action when only the user can fix it', () => {
        expect(syncAttention(snapshot('signed-out'))).toBe('action');
        expect(syncAttention(snapshot('needs-decision', 4))).toBe('action');
    });

    it('shows waiting changes only when the last attempt failed', () => {
        expect(syncAttention(snapshot('offline', 2))).toBe('waiting');
        expect(syncAttention(snapshot('failed', 1))).toBe('waiting');
        expect(syncAttention(snapshot('offline', 0))).toBe('none');
    });

    it('stays quiet while things are fine or about to be', () => {
        for (const status of ['idle', 'syncing', 'synced', 'unsupported', 'not-configured'] as const) {
            expect(syncAttention(snapshot(status, 3))).toBe('none');
        }
    });
});
