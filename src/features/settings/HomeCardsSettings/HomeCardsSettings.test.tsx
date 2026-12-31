import React, { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { act, fireEvent, render, waitFor, within } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { loadHomeCards, saveHomeCards, saveWaterGoal } from '@core/storage';
import type { HomeCardKey } from '@core/utils/homeCards';
import { changeSettingInfo } from '@shared/useSettingInfo';
import HomeCardsSettings from './HomeCardsSettings';

// As the settings screen does, which lays the overlay over the scrolled page.
const Page = ({ openCard }: { openCard?: HomeCardKey }): ReactElement => {
    const [overlay, setOverlay] = useState<ReactNode>(null);
    return <ThemeProvider><HomeCardsSettings openCard={openCard} onOverlay={setOverlay} />{overlay}</ThemeProvider>;
};
const CARDS = {
    order: ['phase', 'today', 'weight', 'water', 'sauna', 'steps'] as HomeCardKey[], hidden: ['water', 'sauna'] as HomeCardKey[], compact: ['steps'] as HomeCardKey[],
    active: ['steps'] as HomeCardKey[],
};
const renderPage = async (openCard?: HomeCardKey) => {
    const view = render(<Page openCard={openCard} />);
    await waitFor(() => expect(loadHomeCards).toHaveBeenCalled());
    await act(async () => undefined);
    return view;
};
const saved = () => jest.mocked(saveHomeCards).mock.calls.at(-1)?.[0];

describe('HomeCardsSettings', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(loadHomeCards).mockResolvedValue(CARDS);
    });

    it('shows the cards in two groups; only a passive one can be switched off (#565)', async () => {
        const { getByTestId, queryByTestId } = await renderPage();
        const active = within(getByTestId('home-cards-active'));
        const passive = within(getByTestId('home-cards-passive'));
        expect(active.getAllByTestId(/^home-card-row-/).map(row => row.props.testID)).toEqual(['home-card-row-today', 'home-card-row-steps']);
        expect(passive.getAllByTestId(/^home-card-row-/)).toHaveLength(4);
        expect(queryByTestId('home-card-off-steps')).toBeNull();
        expect(getByTestId('home-card-off-water')).toBeTruthy();
        // The goal phase has no small tile.
        expect(queryByTestId('home-card-compact-phase')).toBeNull();
    });

    it('changes how big a card is, and switches it off (#331)', async () => {
        const { getByTestId } = await renderPage();
        fireEvent.press(getByTestId('home-card-compact-water'));
        expect(saved()).toMatchObject({ hidden: ['sauna'], compact: ['steps', 'water'] });
        fireEvent.press(getByTestId('home-card-off-weight'));
        expect(saved()?.hidden).toEqual(['sauna', 'weight']);
        fireEvent.press(getByTestId('home-card-full-steps'));
        expect(saved()?.compact).toEqual(['water']);
    });

    it('makes a card active from its sheet, says so, and shows it again', async () => {
        const { getByTestId, queryByTestId } = await renderPage();
        fireEvent.press(getByTestId('home-card-open-sauna'));
        fireEvent.press(getByTestId('home-card-switch-group'));
        expect(saved()).toEqual({ ...CARDS, hidden: ['water'], compact: ['steps', 'sauna'], active: ['steps', 'sauna'] });
        expect(getByTestId('home-card-switched')).toHaveTextContent('HomeCardsSettings:nowActive');
        expect(queryByTestId('home-card-off-sauna')).toBeNull();
        fireEvent.press(getByTestId('home-card-switch-group'));
        expect(saved()?.active).toEqual(['steps']);
    });

    it('opens the settings of the card Start came from, and has no other group for one without a choice', async () => {
        const water = await renderPage('water');
        fireEvent.press(water.getByTestId('water-goal-more'));
        expect(saveWaterGoal).toHaveBeenCalledWith(9);
        water.unmount();
        const today = await renderPage('today');
        expect(today.queryByTestId('home-card-switch-group')).toBeNull();
    });

    it('moves a card on Start past one of the other group', async () => {
        const { getByTestId } = await renderPage('weight');
        fireEvent.press(getByTestId('home-card-up'));
        expect(saved()?.order).toEqual(['phase', 'weight', 'today', 'water', 'sauna', 'steps']);
        // Cards switched off are passed over.
        fireEvent.press(getByTestId('home-card-down'));
        fireEvent.press(getByTestId('home-card-down'));
        expect(saved()?.order).toEqual(['phase', 'today', 'water', 'sauna', 'steps', 'weight']);
    });

    it('sorts and changes the group without dragging, for a screen reader', async () => {
        const { getByTestId } = await renderPage();
        const act = (card: string, actionName: string) => fireEvent(getByTestId(`home-card-open-${card}`), 'accessibilityAction', { nativeEvent: { actionName } });
        act('steps', 'moveUp');
        expect(saved()?.order).toEqual(['phase', 'steps', 'today', 'weight', 'water', 'sauna']);
        act('steps', 'switchGroup');
        expect(saved()?.active).toEqual([]);
    });

    it('says what has no card only while the studies are switched on (#558)', async () => {
        const { getByTestId, queryByTestId } = await renderPage();
        expect(queryByTestId('study-withoutCard')).toBeNull();
        await act(() => changeSettingInfo({ studies: true }));
        expect(getByTestId('study-withoutCard')).toBeTruthy();
        await act(() => changeSettingInfo({ studies: false }));
    });
});
