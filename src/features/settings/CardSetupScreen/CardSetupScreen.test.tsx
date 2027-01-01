import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { loadHomeCards, saveCardSetupSeen, saveHomeCards } from '@core/storage';
import { DEFAULT_HOME_CARDS } from '@core/utils/homeCards';
import type { RootScreenProps } from '@navigation/types';
import { ThemeProvider } from '@theme/ThemeContext';
import CardSetupScreen from './CardSetupScreen';

const show = async (params?: { isFirstSetup?: boolean }) => {
    const navigation = { replace: jest.fn(), goBack: jest.fn() };
    const props = { navigation, route: { key: 'setup', name: 'CardSetup', params } } as unknown as RootScreenProps<'CardSetup'>;
    const screen = render(<ThemeProvider><CardSetupScreen {...props} /></ThemeProvider>);
    await act(async () => undefined);
    return { ...screen, navigation };
};
const saved = () => jest.mocked(saveHomeCards).mock.calls.at(-1)?.[0];

describe('CardSetupScreen (#566)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(loadHomeCards).mockResolvedValue({ ...DEFAULT_HOME_CARDS });
    });

    it('makes a passive card off, compact or large, and an active one compact or large', async () => {
        const { getByTestId, queryByTestId } = await show();
        expect(saveCardSetupSeen).toHaveBeenCalledTimes(1);
        fireEvent.press(getByTestId('setup-water-active'));
        expect(saved()?.active).toEqual(['water']);
        expect(saved()?.hidden).not.toContain('water');
        expect(saved()?.compact).toContain('water');
        expect(queryByTestId('home-card-off-water')).toBeNull();
        fireEvent.press(getByTestId('home-card-full-water'));
        expect(saved()?.compact).not.toContain('water');
        fireEvent.press(getByTestId('setup-water-passive'));
        expect(saved()?.active).toEqual([]);
        expect(saved()?.hidden).not.toContain('water');
        fireEvent.press(getByTestId('home-card-off-water'));
        expect(saved()?.hidden).toContain('water');
        // Nothing to tick off on the heart card.
        expect(queryByTestId('setup-heart-active')).toBeNull();
        fireEvent.press(getByTestId('home-card-compact-heart'));
        expect(saved()?.compact).toContain('heart');
    });

    it('asks for the months only once the sunscreen is on', async () => {
        const { getByTestId, queryByTestId } = await show();
        expect(queryByTestId('sunscreen-month-jan')).toBeNull();
        fireEvent.press(getByTestId('home-card-compact-sunscreen'));
        expect(getByTestId('sunscreen-month-jan')).toBeTruthy();
    });

    it('leads to Start after the first profile, and back otherwise', async () => {
        const first = await show({ isFirstSetup: true });
        fireEvent.press(first.getByTestId('card-setup-done'));
        expect(first.navigation.replace).toHaveBeenCalledWith('Tabs', { screen: 'Dashboard' });
        first.unmount();
        const later = await show();
        fireEvent.press(later.getByTestId('card-setup-done'));
        expect(later.navigation.goBack).toHaveBeenCalled();
    });
});
