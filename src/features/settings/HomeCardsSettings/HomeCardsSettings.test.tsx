import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { loadHomeCards, saveHomeCards, saveWaterGoal } from '@core/storage';
import { changeSettingInfo } from '@shared/useSettingInfo';
import HomeCardsSettings from './HomeCardsSettings';

const renderSection = () => render(<ThemeProvider><HomeCardsSettings /></ThemeProvider>);

describe('HomeCardsSettings', () => {
    beforeEach(() => jest.clearAllMocks());

    it('switches the water card on and sets its daily goal', async () => {
        const { getByTestId, queryByTestId } = renderSection();
        await waitFor(() => expect(loadHomeCards).toHaveBeenCalled());
        expect(queryByTestId('water-goal-more')).toBeNull();

        fireEvent(getByTestId('home-card-water'), 'valueChange', true);
        expect(saveHomeCards).toHaveBeenCalledWith({ order: ['phase', 'today', 'weight', 'water', 'sauna', 'stress', 'caffeine', 'activity'], hidden: ['sauna', 'stress', 'caffeine', 'activity'] });
        fireEvent.press(getByTestId('water-goal-more'));
        expect(saveWaterGoal).toHaveBeenCalledWith(9);
    });

    it('switches a card off and moves a card up for a screen reader', async () => {
        const { getByTestId, getAllByLabelText } = renderSection();
        await waitFor(() => expect(loadHomeCards).toHaveBeenCalled());
        fireEvent(getByTestId('home-card-weight'), 'valueChange', false);
        expect(saveHomeCards).toHaveBeenLastCalledWith({ order: ['phase', 'today', 'weight', 'water', 'sauna', 'stress', 'caffeine', 'activity'], hidden: ['water', 'sauna', 'stress', 'caffeine', 'activity', 'weight'] });

        // The row's handle comes first; the switch carries the same name.
        fireEvent(getAllByLabelText('HomeCardsSettings:today')[0]!, 'accessibilityAction', { nativeEvent: { actionName: 'moveUp' } });
        expect(saveHomeCards).toHaveBeenLastCalledWith({ order: ['today', 'phase', 'weight', 'water', 'sauna', 'stress', 'caffeine', 'activity'], hidden: ['water', 'sauna', 'stress', 'caffeine', 'activity', 'weight'] });
    });

    it('makes a card a small tile and back; the goal phase has none (#331)', async () => {
        const { getByTestId, queryByTestId } = renderSection();
        await waitFor(() => expect(loadHomeCards).toHaveBeenCalled());
        fireEvent.press(getByTestId('home-card-compact-weight'));
        expect(saveHomeCards).toHaveBeenLastCalledWith(expect.objectContaining({ compact: ['weight'] }));
        fireEvent.press(getByTestId('home-card-full-weight'));
        expect(saveHomeCards).toHaveBeenLastCalledWith(expect.objectContaining({ compact: [] }));
        expect(queryByTestId('home-card-compact-phase')).toBeNull();
    });

    it('says what has no card only while the studies are switched on (#558)', async () => {
        const { getByTestId, queryByTestId } = renderSection();
        await waitFor(() => expect(loadHomeCards).toHaveBeenCalled());
        expect(queryByTestId('study-withoutCard')).toBeNull();
        await act(() => changeSettingInfo({ studies: true }));
        expect(getByTestId('study-withoutCard')).toBeTruthy();
        await act(() => changeSettingInfo({ studies: false }));
    });
});
