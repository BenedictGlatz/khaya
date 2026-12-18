import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { loadUserProfile, getDayNutrition, getLatestWeight } from '@core/storage';
import { normalizeProfileSettings } from '@core/calculations';
import type { RootScreenProps } from '@navigation/types';
import { ThemeProvider } from '@theme/ThemeContext';
import { useSyncSnapshot } from '@shared/useSyncSnapshot';
import type { SyncSnapshot, SyncStatus } from '@core/sync';
import DashboardScreen from './DashboardScreen';

// The sync as the dot reads it; by default as on native, where the app stays local.
let mockSnapshot: SyncSnapshot = { status: 'unsupported', pendingChanges: 0, lastSyncAt: null, user: null };
jest.mock('@shared/useSyncSnapshot', () => ({ useSyncSnapshot: jest.fn(() => mockSnapshot) }));
const syncStands = (status: SyncStatus, pendingChanges = 0): void => {
    mockSnapshot = { status, pendingChanges, lastSyncAt: null, user: 'me@example.org' };
};

const navigation = { navigate: jest.fn() };

const renderScreen = () => {
    const props = { navigation, route: { key: 'Dashboard', name: 'Dashboard' } } as unknown as RootScreenProps<'Dashboard'>;
    return render(<ThemeProvider><DashboardScreen {...props} /></ThemeProvider>);
};

describe('DashboardScreen', () => {
    beforeEach(() => {
        navigation.navigate.mockClear();
        syncStands('unsupported');
        jest.mocked(loadUserProfile).mockResolvedValue(null);
        jest.mocked(getLatestWeight).mockResolvedValue(null);
    });

    it('greets for the time of day and names no one before setup', async () => {
        const { findByText, getByText } = renderScreen();
        expect(await findByText('DashboardScreen:fallbackName')).toBeTruthy();
        expect(getByText(/DashboardScreen:good(Morning|Afternoon|Evening),/)).toBeTruthy();
    });

    it('shows the profile name once loaded', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue({
            name: 'Lukas', weight: 80, height: 180, birthday: '1995-05-15', gender: 'M',
            kcalAdjustment: 0, gymCost: 0, settings: normalizeProfileSettings(null),
            activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 },
        });
        const { findByText } = renderScreen();
        expect(await findByText('Lukas')).toBeTruthy();
    });

    it('counts the ticked meals as eaten, or the whole plan when the user chose so (#245)', async () => {
        const profile = {
            name: 'Lukas', weight: 80, height: 180, birthday: '1995-05-15', gender: 'M' as const,
            kcalAdjustment: 0, gymCost: 0, settings: normalizeProfileSettings(null),
            activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 },
        };
        const totals = (calories: number) => ({ calories, protein: 10, carbs: 10, fat: 10, price: 0 });
        jest.mocked(getDayNutrition).mockResolvedValue({ date: '2026-12-18', entries: [], planned: totals(2345), consumed: totals(678) });

        jest.mocked(loadUserProfile).mockResolvedValue(profile);
        const ticked = renderScreen();
        // Both Start cards show what counts as eaten.
        expect(await ticked.findAllByText('678')).toHaveLength(2);
        expect(ticked.queryByTestId('today-counts-planned')).toBeNull();
        ticked.unmount();

        jest.mocked(loadUserProfile).mockResolvedValue({ ...profile, settings: normalizeProfileSettings({ startCountsPlanned: true }) });
        const planned = renderScreen();
        expect(await planned.findByTestId('today-counts-planned')).toBeTruthy();
        // The ring formats with the device's thousands separator, the Today card without one.
        expect(planned.queryAllByText(/^2\D?345$/)).toHaveLength(2);
        expect(planned.queryAllByText('678')).toHaveLength(0);
    });

    it('opens the settings', async () => {
        const { getByLabelText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByLabelText('DashboardScreen:openSettings'));
        expect(navigation.navigate).toHaveBeenCalledWith('Settings');
    });

    it('shows no dot on the gear while the sync needs nothing', async () => {
        syncStands('synced', 2);
        const { queryByTestId } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        expect(queryByTestId('dashboard-sync-dot-waiting')).toBeNull();
        expect(queryByTestId('dashboard-sync-dot-action')).toBeNull();
    });

    it('shows an amber dot while changes wait after a failed attempt', async () => {
        syncStands('offline', 3);
        const { getByTestId, getByLabelText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        expect(getByTestId('dashboard-sync-dot-waiting')).toBeTruthy();
        expect(getByLabelText('DashboardScreen:syncWaiting')).toBeTruthy();
    });

    it('shows a red dot when only the user can fix the sync', async () => {
        syncStands('signed-out');
        const { getByTestId, getByLabelText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        expect(getByTestId('dashboard-sync-dot-action')).toBeTruthy();
        fireEvent.press(getByLabelText('DashboardScreen:syncAction'));
        expect(navigation.navigate).toHaveBeenCalledWith('Settings');
        expect(useSyncSnapshot).toHaveBeenCalled();
    });
});
