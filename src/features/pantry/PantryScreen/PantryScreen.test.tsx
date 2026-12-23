import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { loadUserProfile } from '@core/storage';
import type { UserProfile } from '@core/storage/types';
import { toLocalISODate } from '@core/utils/dates';
import { ThemeProvider } from '@theme/ThemeContext';
import PantryScreen from './PantryScreen';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const open = () => render(<SafeAreaProvider initialMetrics={metrics}><ThemeProvider><PantryScreen /></ThemeProvider></SafeAreaProvider>);
const today = new Date();
const profileShoppingOn = (day: number) => ({ name: 'A', settings: { weekStartDay: day } }) as unknown as UserProfile;

describe('PantryScreen', () => {
    beforeEach(() => jest.mocked(AsyncStorage.getItem).mockResolvedValue(null));
    afterEach(() => {
        jest.mocked(loadUserProfile).mockResolvedValue(null);
        jest.mocked(AsyncStorage.getItem).mockResolvedValue(null);
    });

    it('switches between its views and remembers the choice', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue(profileShoppingOn((today.getDay() + 1) % 7));
        const { getByTestId, queryByTestId } = open();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        // Queries skip what is hidden from the user.
        expect(getByTestId('screen-ingredients')).toBeVisible();
        expect(queryByTestId('screen-cart', { includeHiddenElements: false })).toBeNull();
        fireEvent.press(getByTestId('pantry-ingredients-to-shopping'));
        expect(getByTestId('screen-cart')).toBeVisible();
        expect(AsyncStorage.setItem).toHaveBeenCalledWith('@app_pantry_view', JSON.stringify({ view: 'shopping', on: toLocalISODate(today) }));
    });

    it('opens on the shopping list on the shopping day', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue(profileShoppingOn(today.getDay()));
        const { getByTestId } = open();
        await waitFor(() => expect(getByTestId('screen-cart')).toBeVisible());
    });
});
