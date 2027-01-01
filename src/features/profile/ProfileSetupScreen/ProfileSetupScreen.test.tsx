import React from 'react';
import { Alert } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { loadUserProfile, saveUserProfile } from '@core/storage';
import type { UserProfile } from '@core/storage/types';
import type { RootScreenProps } from '@navigation/types';
import ProfileSetupScreen from './ProfileSetupScreen';
import { ThemeProvider } from '@theme/ThemeContext';

const navigation = { navigate: jest.fn(), popTo: jest.fn(), replace: jest.fn(), goBack: jest.fn(), canGoBack: jest.fn(() => true) };

const renderScreen = () => {
    const props = { navigation, route: { key: 'ProfileSetup', name: 'ProfileSetup' } } as unknown as RootScreenProps<'ProfileSetup'>;
    return render(<ThemeProvider><ProfileSetupScreen {...props} /></ThemeProvider>);
};

describe('ProfileSetupScreen', () => {
    afterEach(() => {
        jest.restoreAllMocks();
        navigation.replace.mockClear();
    });

    it('asks for the starting weight and hides the navigation on a first setup', async () => {
        const { findByText, queryByText } = renderScreen();
        expect(await findByText('ProfileSetupScreen:startingWeight')).toBeTruthy();
        expect(queryByText('BottomNav:home')).toBeNull();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
    });

    it('leaves the calorie offset and gym cost to editing, where the starting weight is not asked', async () => {
        const first = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        expect(first.queryByTestId('profile-kcal-adjustment')).toBeNull();
        first.unmount();

        jest.mocked(loadUserProfile).mockResolvedValueOnce({ name: 'Alex', height: 170, gender: 'M', birthday: '1990-01-01', kcalAdjustment: 100, gymCost: 30 } as Awaited<ReturnType<typeof loadUserProfile>>);
        const editing = renderScreen();
        expect(await editing.findByTestId('profile-kcal-adjustment')).toBeTruthy();
        expect(editing.queryByTestId('profile-weight')).toBeNull();
    });

    it('names the first missing field instead of saving', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByText('ProfileSetupScreen:saveAndContinue'));
        await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('common:error', 'ProfileSetupScreen:missingName'));
        expect(navigation.replace).not.toHaveBeenCalled();
    });

    it('goes to the dashboard after saving a complete form', async () => {
        const { getByText, getByPlaceholderText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.changeText(getByPlaceholderText('ProfileSetupScreen:namePlaceholder'), 'Alex');
        fireEvent.changeText(getByPlaceholderText('180'), '170');
        fireEvent.changeText(getByPlaceholderText('80.0'), '65');
        fireEvent.press(getByText('ProfileSetupScreen:saveAndContinue'));
        await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith('CardSetup', { isFirstSetup: true }));
    });

    it('saves an edit by itself and says what is missing', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue({
            name: 'Alex', gender: 'male', height: 180, birthday: '1995-04-02', settings: {},
            activities: { sleep: 8, relaxed: 16, light: 0, moderate: 0, strenuous: 0, veryStrenuous: 0 },
        } as unknown as UserProfile);
        const { getByTestId, findByTestId, queryByTestId, getByDisplayValue, getByPlaceholderText } = renderScreen();
        await findByTestId('profile-level');
        expect(queryByTestId('profile-save')).toBeNull();
        fireEvent.changeText(getByDisplayValue('Alex'), '');
        expect(getByTestId('auto-save-problem')).toBeTruthy();
        fireEvent.changeText(getByPlaceholderText('ProfileSetupScreen:namePlaceholder'), 'Sam');
        await waitFor(() => expect(saveUserProfile).toHaveBeenCalledWith(expect.objectContaining({ name: 'Sam' })));
        expect(navigation.replace).not.toHaveBeenCalled();
        jest.mocked(loadUserProfile).mockResolvedValue(null);
    });

    it('goes back with the arrow, and shows none when there is nowhere to go back to', async () => {
        const first = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(first.getByTestId('profile-back'));
        expect(navigation.goBack).toHaveBeenCalled();
        first.unmount();

        // Opened as the app's first screen, after a reset: no way back.
        navigation.canGoBack.mockReturnValue(false);
        const second = renderScreen();
        expect(second.queryByTestId('profile-back')).toBeNull();
        navigation.canGoBack.mockReturnValue(true);
    });
});
