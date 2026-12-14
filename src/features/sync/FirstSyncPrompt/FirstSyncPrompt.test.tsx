import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { exportBackup } from '@core/backup';
import { replaceDeviceDataWithAccount } from '@core/sync';
import type { SyncSnapshot } from '@core/sync';
import FirstSyncPrompt from './FirstSyncPrompt';

let mockSnapshot: SyncSnapshot = { status: 'needs-decision', pendingChanges: 0, lastSyncAt: null, user: 'me@example.org' };

jest.mock('@core/sync', () => ({
    subscribeSync: () => () => undefined,
    getSyncSnapshot: () => mockSnapshot,
    replaceDeviceDataWithAccount: jest.fn(() => Promise.resolve()),
}));
jest.mock('@core/backup', () => ({ exportBackup: jest.fn(() => Promise.resolve()) }));

const renderPrompt = () => render(<ThemeProvider><FirstSyncPrompt /></ThemeProvider>);

describe('FirstSyncPrompt', () => {
    beforeEach(() => {
        jest.mocked(replaceDeviceDataWithAccount).mockClear();
        mockSnapshot = { status: 'needs-decision', pendingChanges: 0, lastSyncAt: null, user: 'me@example.org' };
    });

    it('stays hidden unless the sync waits for the decision', () => {
        mockSnapshot = { ...mockSnapshot, status: 'synced' };
        expect(renderPrompt().queryByTestId('first-sync-prompt')).toBeNull();
    });

    it('offers a backup, then takes the account\'s data', async () => {
        const { getByTestId, findByText } = renderPrompt();
        fireEvent.press(getByTestId('first-sync-backup'));
        expect(await findByText('FirstSyncPrompt:backupSaved')).toBeTruthy();
        expect(exportBackup).toHaveBeenCalled();

        fireEvent.press(getByTestId('first-sync-replace'));
        await waitFor(() => expect(replaceDeviceDataWithAccount).toHaveBeenCalled());
    });

    it('closes for later without changing anything', () => {
        const { getByTestId, queryByTestId } = renderPrompt();
        fireEvent.press(getByTestId('first-sync-later'));
        expect(queryByTestId('first-sync-prompt')).toBeNull();
        expect(replaceDeviceDataWithAccount).not.toHaveBeenCalled();
    });
});
