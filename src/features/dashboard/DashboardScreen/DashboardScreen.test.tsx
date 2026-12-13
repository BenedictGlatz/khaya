import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { loadUserProfile, getLatestWeight } from '@core/storage';
import { normalizeProfileSettings } from '@core/calculations';
import type { RootScreenProps } from '@navigation/types';
import { ThemeProvider } from '@theme/ThemeContext';
import DashboardScreen from './DashboardScreen';

const navigation = { navigate: jest.fn() };

const renderScreen = () => {
    const props = { navigation, route: { key: 'Dashboard', name: 'Dashboard' } } as unknown as RootScreenProps<'Dashboard'>;
    return render(<ThemeProvider><DashboardScreen {...props} /></ThemeProvider>);
};

describe('DashboardScreen', () => {
    beforeEach(() => {
        navigation.navigate.mockClear();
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

    it('opens the settings', async () => {
        const { getByLabelText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByLabelText('DashboardScreen:openSettings'));
        expect(navigation.navigate).toHaveBeenCalledWith('Settings');
    });

    it('navigates through the bottom bar but stays put on Home', async () => {
        const { getByText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByText('BottomNav:home'));
        expect(navigation.navigate).not.toHaveBeenCalled();
        fireEvent.press(getByText('BottomNav:cart'));
        expect(navigation.navigate).toHaveBeenCalledWith('Cart');
    });
});
