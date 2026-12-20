import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import type { SyncSnapshot, SyncStatus } from '@core/sync';
import { messageAlert } from '@core/utils/confirmAlert';
import SyncButton from './SyncButton';

// The sync as the button reads it, and what a run leaves behind.
let mockStatus: SyncStatus = 'synced';
let mockStatusAfterRun: SyncStatus = 'synced';
const mockSyncNow = jest.fn(async () => { mockStatus = mockStatusAfterRun; });
const snapshot = (): SyncSnapshot => ({ status: mockStatus, pendingChanges: 0, lastSyncAt: null, user: 'me@example.org' });
jest.mock('@core/sync', () => ({
    syncNow: () => mockSyncNow(),
    getSyncSnapshot: () => snapshot(),
}));
jest.mock('@shared/useSyncSnapshot', () => ({ useSyncSnapshot: () => snapshot() }));
jest.mock('@core/utils/confirmAlert', () => ({ messageAlert: jest.fn() }));

const renderButton = () => render(<ThemeProvider><SyncButton /></ThemeProvider>);

describe('SyncButton', () => {
    beforeEach(() => {
        mockStatus = 'synced';
        mockStatusAfterRun = 'synced';
        mockSyncNow.mockClear();
        jest.mocked(messageAlert).mockClear();
    });

    it('is absent in the native app, which does not sync', () => {
        mockStatus = 'unsupported';
        expect(renderButton().queryByTestId('dashboard-sync')).toBeNull();
    });

    it('syncs on a tap and says nothing when it worked', async () => {
        const { getByLabelText } = renderButton();
        fireEvent.press(getByLabelText('SyncButton:syncNow'));
        await waitFor(() => expect(mockSyncNow).toHaveBeenCalledTimes(1));
        expect(messageAlert).not.toHaveBeenCalled();
    });

    it('says why when the sync could not finish', async () => {
        mockStatusAfterRun = 'offline';
        const { getByLabelText } = renderButton();
        fireEvent.press(getByLabelText('SyncButton:syncNow'));
        await waitFor(() => expect(messageAlert).toHaveBeenCalledWith('SyncButton:offlineTitle', 'SyncButton:offlineMessage', 'offline'));
    });

    it('tells the user to sign in again when the login ran out', async () => {
        mockStatusAfterRun = 'signed-out';
        const { getByLabelText } = renderButton();
        fireEvent.press(getByLabelText('SyncButton:syncNow'));
        await waitFor(() => expect(messageAlert).toHaveBeenCalledWith('SyncButton:signedOutTitle', 'SyncButton:signedOutMessage', 'cloud'));
    });
});
