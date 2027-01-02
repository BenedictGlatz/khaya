import React from 'react';
import { View } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { addCaffeineIntake, loadUserProfile, getDayNutrition, getLatestWeight, loadHomeCards, loadSunscreenMonths, saveStressLevel, saveIsMissed, saveWaterGlasses } from '@core/storage';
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
        jest.mocked(loadHomeCards).mockResolvedValue({ order: ['phase', 'today', 'water'], hidden: ['water'], active: ['water', 'sauna', 'steps', 'sleep'] });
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
        // The Today card shows what counts as eaten.
        expect(await ticked.findByText('678')).toBeTruthy();
        expect(ticked.queryByTestId('today-counts-planned')).toBeNull();
        ticked.unmount();

        jest.mocked(loadUserProfile).mockResolvedValue({ ...profile, settings: normalizeProfileSettings({ startCountsPlanned: true }) });
        const planned = renderScreen();
        expect(await planned.findByTestId('today-counts-planned')).toBeTruthy();
        expect(planned.getByText(/^2\D?345$/)).toBeTruthy();
        expect(planned.queryAllByText('678')).toHaveLength(0);
    });

    it('shows the cards the user keeps, in their order, with the water card only when on (#257)', async () => {
        const hidden = renderScreen();
        await waitFor(() => expect(loadHomeCards).toHaveBeenCalled());
        expect(hidden.queryByTestId('water-card')).toBeNull();
        hidden.unmount();

        jest.mocked(loadHomeCards).mockResolvedValue({ order: ['water', 'today', 'phase'], hidden: ['phase'], active: ['water', 'sauna', 'steps', 'sleep'] });
        const { findByTestId, getByTestId } = renderScreen();
        await findByTestId('water-card');
        fireEvent.press(getByTestId('water-add'));
        expect(saveWaterGlasses).toHaveBeenCalledWith(expect.any(String), 1);
        fireEvent.press(getByTestId('water-change-goal'));
        expect(navigation.navigate).toHaveBeenCalledWith('Settings', { page: 'home', card: 'water' });
    });

    it('shows every card, large or as tiles, each in its piece for the black hole', async () => {
        const order = ['phase', 'today', 'water', 'sauna', 'stress', 'caffeine', 'activity', 'steps', 'sleep'] as const;
        jest.mocked(loadHomeCards).mockResolvedValue({ order: [...order], hidden: [], active: ['water', 'sauna', 'stress', 'steps', 'sleep'] });
        const large = renderScreen();
        await large.findByTestId('water-card');
        for (const id of ['phase-selector', 'today-to-planner', 'weight-log-open', 'sauna-card', 'stress-card', 'caffeine-card', 'activity-card', 'steps-card', 'sleep-card']) {
            expect(large.getByTestId(id)).toBeTruthy();
        }
        large.unmount();

        jest.mocked(loadHomeCards).mockResolvedValue({ order: [...order], hidden: [], compact: ['water', 'sauna', 'stress', 'steps', 'sleep'], active: ['water', 'sauna', 'stress', 'steps', 'sleep'] });
        const small = renderScreen();
        await small.findByText('CompactCards:water');
        expect(small.queryByTestId('water-card')).toBeNull();
        expect(small.getByTestId('caffeine-card')).toBeTruthy();
        expect(small.getByTestId('steps-tile')).toBeTruthy();
        expect(small.getByTestId('sleep-tile')).toBeTruthy();
    });

    it('puts all that goes by itself into one card, between the active cards and those that only show something (#612)', async () => {
        jest.mocked(loadHomeCards).mockResolvedValue({ order: ['today', 'phase', 'stress', 'caffeine', 'water', 'steps', 'sauna'], hidden: ['sauna'], compact: ['stress'], active: ['stress'] });
        const { findByTestId, getByTestId, getByText, queryByTestId, UNSAFE_getAllByType } = renderScreen();
        await findByTestId('passive-card');
        for (const id of ['water-card', 'steps-card', 'passive-sauna', 'passive-stress']) expect(queryByTestId(id)).toBeNull();
        fireEvent.press(getByTestId('passive-water'));
        expect(saveIsMissed).toHaveBeenLastCalledWith(expect.any(String), 'water', true);
        const ids = UNSAFE_getAllByType(View).map(({ props }) => String(props.testID));
        const places = ['stress-tile', 'passive-card', 'caffeine-card'].map(id => ids.indexOf(id));
        expect(places).toEqual([...places].sort((one, other) => one - other));
        expect(places[1]).toBeGreaterThan(0);
        // The active stress tile has no level until one is chosen.
        expect(getByText('common:stillOpen')).toBeTruthy();
    });

    it('shows the sunscreen card only in its months (#557)', async () => {
        jest.mocked(loadHomeCards).mockResolvedValue({ order: ['contacts', 'sunscreen', 'smoking', 'today'], hidden: [], compact: ['smoking'], active: [] });
        const inSeason = renderScreen();
        expect(await inSeason.findByTestId('passive-sunscreen')).toBeTruthy();
        expect(inSeason.getByTestId('passive-contacts')).toBeTruthy();
        expect(inSeason.getByTestId('passive-smoking')).toBeTruthy();
        inSeason.unmount();
        jest.mocked(loadSunscreenMonths).mockResolvedValueOnce([]).mockResolvedValueOnce([]);
        const outside = renderScreen();
        expect(await outside.findByTestId('passive-contacts')).toBeTruthy();
        expect(outside.queryByTestId('passive-sunscreen')).toBeNull();
    });

    it('shows the stress card when it is on, and rates today and the week (#317)', async () => {
        jest.mocked(loadHomeCards).mockResolvedValue({ order: ['stress', 'today', 'phase', 'water'], hidden: ['water'], active: ['water', 'sauna', 'stress', 'steps', 'sleep'] });
        const { findByTestId, getByTestId } = renderScreen();
        await findByTestId('stress-card');
        fireEvent.press(getByTestId('stress-today-3'));
        expect(saveStressLevel).toHaveBeenLastCalledWith([expect.any(String)], 3);
        fireEvent.press(getByTestId('stress-open-week'));
        fireEvent.press(getByTestId('stress-week-previous'));
        fireEvent.press(getByTestId('stress-all-5'));
        expect(jest.mocked(saveStressLevel).mock.calls.at(-1)?.[0]).toHaveLength(7);
    });

    it('shows the caffeine card when it is on, and logs a drink (#332)', async () => {
        jest.mocked(loadHomeCards).mockResolvedValue({ order: ['caffeine', 'phase', 'today', 'water', 'stress'], hidden: ['water', 'stress'], active: ['water', 'sauna', 'steps', 'sleep'] });
        const { findByTestId, getByTestId } = renderScreen();
        await findByTestId('caffeine-card');
        fireEvent.press(getByTestId('caffeine-add'));
        fireEvent.press(getByTestId('caffeine-drink-espresso'));
        expect(addCaffeineIntake).toHaveBeenCalledWith(expect.objectContaining({ mg: 80, drink: 'espresso' }));
        expect(getByTestId('caffeine-bedtime')).toHaveTextContent('CaffeineCard:bedFrom');
    });

    it('opens the settings', async () => {
        const { getByLabelText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByLabelText('SettingsButton:openSettings'));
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
        expect(getByLabelText('SettingsButton:syncWaiting')).toBeTruthy();
    });

    it('shows a red dot when only the user can fix the sync', async () => {
        syncStands('signed-out');
        const { getByTestId, getByLabelText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        expect(getByTestId('dashboard-sync-dot-action')).toBeTruthy();
        fireEvent.press(getByLabelText('SettingsButton:syncAction'));
        expect(navigation.navigate).toHaveBeenCalledWith('Settings');
        expect(useSyncSnapshot).toHaveBeenCalled();
    });
});
