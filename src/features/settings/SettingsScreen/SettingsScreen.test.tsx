import React from 'react';
import { Alert } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { loadUserProfile, saveUserProfile } from '@core/storage';
import { APP_VERSION } from '@core/constants/appVersion';
import type { RootScreenProps } from '@navigation/types';
import { ThemeProvider } from '@theme/ThemeContext';
import SettingsScreen from './SettingsScreen';

jest.mock('@core/utils/seedDatabase', () => ({
    seedDatabase: jest.fn(() => Promise.resolve({ success: true, ingredientsAdded: 3, dishesAdded: 2 })),
}));

const navigation = { navigate: jest.fn(), goBack: jest.fn() };

const renderScreen = () => {
    const props = { navigation, route: { key: 'Settings', name: 'Settings' } } as unknown as RootScreenProps<'Settings'>;
    return render(<ThemeProvider><SettingsScreen {...props} /></ThemeProvider>);
};

describe('SettingsScreen', () => {
    afterEach(() => {
        jest.restoreAllMocks();
        navigation.navigate.mockClear();
        navigation.goBack.mockClear();
    });

    it('shows the version from app.json', async () => {
        const { findByText } = renderScreen();
        expect(await findByText(APP_VERSION)).toBeTruthy();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
    });

    it('asks for a complete profile while there is no TDEE, and hides the preview', async () => {
        const { findAllByText, queryByText } = renderScreen();
        expect(await findAllByText('PhaseCard:completeProfile')).toHaveLength(2);
        expect(queryByText('CaloriePreview:title')).toBeNull();
    });

    it('stores the chosen week start day', async () => {
        jest.mocked(saveUserProfile).mockClear();
        const { getByText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByText('WeekStartPicker:fri'));
        await waitFor(() => expect(saveUserProfile).toHaveBeenCalledWith(
            expect.objectContaining({ settings: expect.objectContaining({ weekStartDay: 5 }) }),
        ));
    });

    it('opens the profile and goes back', async () => {
        const { getByText, getByLabelText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByText('SettingsScreen:editProfile'));
        expect(navigation.navigate).toHaveBeenCalledWith('ProfileSetup');
        fireEvent.press(getByLabelText('SettingsScreen:back'));
        expect(navigation.goBack).toHaveBeenCalled();
    });

    it('reports what seeding added', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByText('SettingsScreen:seedSampleData'));
        await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('SettingsScreen:seedSampleData', 'SettingsScreen:seedSuccess'));
    });
});
