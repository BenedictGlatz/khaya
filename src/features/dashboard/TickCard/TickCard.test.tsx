import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { loadTick, saveTick } from '@core/storage';
import type { TickCardKey } from '@core/utils/tickCards';
import { ThemeProvider } from '@theme/ThemeContext';
import TickCard, { TickTile } from './index';

const TODAY = '2026-12-30';
const YESTERDAY = '2026-12-29';
const show = async (card: TickCardKey, isPassive: boolean, Shown = TickCard) => {
    const onOpenSettings = jest.fn();
    const screen = render(<ThemeProvider><Shown card={card} today={TODAY} isPassive={isPassive} onOpenSettings={onOpenSettings} /></ThemeProvider>);
    await act(async () => undefined);
    return { ...screen, onOpenSettings };
};

describe('the cards that are one tick a day', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(loadTick).mockResolvedValue(null);
    });

    it('waits for the tick while active, and can be taken back', async () => {
        const { getByTestId } = await show('contacts', false);
        expect(getByTestId('contacts-status')).toHaveTextContent('TickCard:contactsOpen');
        fireEvent.press(getByTestId('contacts-tick'));
        expect(saveTick).toHaveBeenLastCalledWith(TODAY, 'contacts', true);
        expect(getByTestId('contacts-status')).toHaveTextContent('TickCard:contactsDone');
        fireEvent.press(getByTestId('contacts-tick'));
        expect(saveTick).toHaveBeenLastCalledWith(TODAY, 'contacts', null);
    });

    it('ticks itself off while passive, until the user says no', async () => {
        const { getByTestId } = await show('sunscreen', true);
        expect(getByTestId('sunscreen-status')).toHaveTextContent('TickCard:assumed');
        fireEvent.press(getByTestId('sunscreen-tick'));
        expect(saveTick).toHaveBeenLastCalledWith(TODAY, 'sunscreen', false);
        expect(getByTestId('sunscreen-status')).toHaveTextContent('TickCard:sunscreenMissed');
    });

    it('takes a day with smoking without blame, and is glad about the first one without', async () => {
        const open = await show('smoking', false);
        fireEvent.press(open.getByTestId('smoking-smoked'));
        expect(saveTick).toHaveBeenLastCalledWith(TODAY, 'smoking', false);
        expect(open.getByTestId('smoking-status')).toHaveTextContent('TickCard:smokingMissed');
        expect(open.queryByTestId('smoking-smoked')).toBeNull();
        open.unmount();
        jest.mocked(loadTick).mockImplementation(date => Promise.resolve(date === YESTERDAY ? false : true));
        expect((await show('smoking', false)).getByTestId('smoking-status')).toHaveTextContent('TickCard:smokingAgain');
    });

    it('is a tile with the same tick, which opens the settings beside it', async () => {
        const { getByTestId, getByText, onOpenSettings } = await show('smoking', true, TickTile);
        expect(getByText('common:byItself')).toBeTruthy();
        fireEvent.press(getByTestId('smoking-tile-tick'));
        expect(getByText('TickCard:smokedShort')).toBeTruthy();
        expect(onOpenSettings).not.toHaveBeenCalled();
        fireEvent.press(getByTestId('smoking-tile'));
        expect(onOpenSettings).toHaveBeenCalledTimes(1);
    });
});
