import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeProvider } from '@theme/ThemeContext';
import { saveAccentHue } from '@core/storage';
import AppearanceSettings from './AppearanceSettings';

const renderPage = () => render(<ThemeProvider><AppearanceSettings /></ThemeProvider>);

describe('AppearanceSettings', () => {
    beforeEach(() => jest.clearAllMocks());

    it('starts dark and switches the mode, keeping it on the device', async () => {
        const { getByTestId } = renderPage();
        expect(getByTestId('appearance-mode-dark').props.accessibilityState).toEqual({ selected: true });
        fireEvent.press(getByTestId('appearance-mode-system'));
        expect(getByTestId('appearance-mode-system').props.accessibilityState).toEqual({ selected: true });
        await waitFor(() => expect(AsyncStorage.setItem).toHaveBeenCalledWith('@app_theme', 'system'));
    });

    it('stores a picked accent and offers to reset it', async () => {
        const { getByTestId, queryByTestId } = renderPage();
        expect(queryByTestId('appearance-accent-reset')).toBeNull();
        fireEvent(getByTestId('appearance-accent'), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
        expect(saveAccentHue).toHaveBeenCalledWith(97);

        fireEvent.press(getByTestId('appearance-accent-reset'));
        expect(saveAccentHue).toHaveBeenLastCalledWith(null);
        expect(queryByTestId('appearance-accent-reset')).toBeNull();
    });
});
