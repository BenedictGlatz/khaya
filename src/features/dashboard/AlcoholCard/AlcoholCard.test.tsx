import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { addAlcoholDrink, loadAlcoholDays, removeAlcoholDrink, saveNoAlcohol } from '@core/storage';
import { ThemeProvider } from '@theme/ThemeContext';
import AlcoholCard, { AlcoholTile } from './index';

const TODAY = '2026-12-30';
const show = async (isPassive: boolean, isTile = false) => {
    const screen = render(
        <ThemeProvider>{isTile ? <AlcoholTile today={TODAY} isPassive={isPassive} /> : <AlcoholCard today={TODAY} isPassive={isPassive} onOpenSettings={jest.fn()} />}</ThemeProvider>,
    );
    await act(async () => undefined);
    return screen;
};

describe('the alcohol card (#568)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(loadAlcoholDays).mockResolvedValue({ '2026-12-27': { drinks: [{ id: 'a', drink: 'beerLarge' }], isNoneNoted: false } });
    });

    it('ticks a day without while active, and takes it back', async () => {
        const { getByTestId } = await show(false);
        expect(getByTestId('alcohol-status')).toHaveTextContent('common:stillOpen');
        fireEvent.press(getByTestId('alcohol-none'));
        expect(saveNoAlcohol).toHaveBeenLastCalledWith(TODAY, true);
        expect(getByTestId('alcohol-status')).toHaveTextContent('AlcoholCard:noted');
        fireEvent.press(getByTestId('alcohol-none'));
        expect(saveNoAlcohol).toHaveBeenLastCalledWith(TODAY, false);
    });

    it('logs a drink with its size, says the risk of the week, and takes the last one back', async () => {
        const { getByTestId, queryByTestId } = await show(true);
        expect(getByTestId('alcohol-status')).toHaveTextContent('AlcoholCard:assumed');
        expect(getByTestId('alcohol-risk')).toHaveTextContent('AlcoholCard:low');
        fireEvent.press(getByTestId('alcohol-beer'));
        fireEvent.press(getByTestId('alcohol-beer-back'));
        fireEvent.press(getByTestId('alcohol-beer'));
        fireEvent.press(getByTestId('alcohol-beer-small'));
        expect(addAlcoholDrink).toHaveBeenLastCalledWith(TODAY, { id: expect.any(String), drink: 'beerSmall' });
        // 20 g and 13 g in seven days.
        expect(getByTestId('alcohol-count')).toHaveTextContent('2');
        expect(getByTestId('alcohol-risk')).toHaveTextContent('AlcoholCard:moderate');
        expect(queryByTestId('alcohol-none')).toBeNull();
        fireEvent.press(getByTestId('alcohol-wine'));
        fireEvent.press(getByTestId('alcohol-undo'));
        const wine = jest.mocked(addAlcoholDrink).mock.calls.at(-1)?.[1];
        expect(removeAlcoholDrink).toHaveBeenLastCalledWith(TODAY, wine?.id);
        expect(getByTestId('alcohol-count')).toHaveTextContent('2');
    });

    it('is a tile that ticks a day without, and opens the sheet for a drink', async () => {
        const active = await show(false, true);
        fireEvent.press(active.getByTestId('alcohol-tile-tick'));
        expect(saveNoAlcohol).toHaveBeenLastCalledWith(TODAY, true);
        active.unmount();
        const passive = await show(true, true);
        fireEvent.press(passive.getByTestId('alcohol-tile-tick'));
        fireEvent.press(passive.getByTestId('alcohol-spirits'));
        expect(addAlcoholDrink).toHaveBeenLastCalledWith(TODAY, expect.objectContaining({ drink: 'spirits' }));
    });
});
