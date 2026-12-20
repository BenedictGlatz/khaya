import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { syncNow } from '@core/sync';
import type { SyncSnapshot } from '@core/sync';
import CloudSyncSection from './CloudSyncSection';

let mockSnapshot: SyncSnapshot = { status: 'synced', pendingChanges: 0, lastSyncAt: 1_800_000_000_000, user: 'me@example.org' };

jest.mock('@core/sync', () => ({
    subscribeSync: () => () => undefined,
    getSyncSnapshot: () => mockSnapshot,
    syncNow: jest.fn(() => Promise.resolve()),
    replaceDeviceDataWithAccount: jest.fn(() => Promise.resolve()),
}));

const renderSection = () => render(<ThemeProvider><CloudSyncSection /></ThemeProvider>);

describe('CloudSyncSection', () => {
    it('says everything is saved, for which account, and syncs on demand', () => {
        const { getByTestId, queryByTestId, getByText } = renderSection();
        expect(getByTestId('cloud-sync-status').props.children).toBe('CloudSyncSection:synced');
        expect(getByText('CloudSyncSection:lastSynced')).toBeTruthy();
        expect(queryByTestId('cloud-sync-pending')).toBeNull();
        expect(getByText('CloudSyncSection:account')).toBeTruthy();
        fireEvent.press(getByTestId('cloud-sync-now'));
        expect(syncNow).toHaveBeenCalled();
    });

    it('counts the changes not saved yet while offline', () => {
        mockSnapshot = { ...mockSnapshot, status: 'offline', pendingChanges: 2 };
        const { getByTestId } = renderSection();
        expect(getByTestId('cloud-sync-status').props.children).toBe('CloudSyncSection:offline');
        expect(getByTestId('cloud-sync-pending').props.children).toBe('CloudSyncSection:pending');
    });

    it('asks to sign in again once the login ran out', () => {
        mockSnapshot = { ...mockSnapshot, status: 'signed-out' };
        expect(renderSection().getByTestId('cloud-sync-status').props.children).toBe('CloudSyncSection:signedOut');
    });

    it('offers the decision the first sync waits for', () => {
        mockSnapshot = { ...mockSnapshot, status: 'needs-decision', pendingChanges: 3 };
        const { getByTestId, queryByTestId } = renderSection();
        expect(getByTestId('cloud-sync-decide')).toBeTruthy();
        expect(queryByTestId('cloud-sync-now')).toBeNull();
        expect(queryByTestId('cloud-sync-pending')).toBeNull();
    });
});
