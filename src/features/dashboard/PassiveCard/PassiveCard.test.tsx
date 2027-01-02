import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { addAlcoholDrink, loadBedtime, loadIsMissed, loadStepsDays, loadTick, saveIsMissed, saveTick } from '@core/storage';
import type { TrackingChoiceCard } from '@core/utils/homeCards';
import type { SaunaState } from '@features/dashboard/useSauna';
import type { WaterState } from '@features/dashboard/useWater';
import { ThemeProvider } from '@theme/ThemeContext';
import PassiveCard from './PassiveCard';

const TODAY = '2027-01-04';
const water = { glasses: 0, goal: 8, addGlass: jest.fn(), removeGlass: jest.fn() } as unknown as WaterState;
const sauna = { isOn: false, toggle: jest.fn() } as unknown as SaunaState;
const onOpenStress = jest.fn();
const show = async (cards: TrackingChoiceCard[], change: { water?: WaterState; stressLevel?: 5 } = {}) => {
    const screen = render(
        <ThemeProvider>
            <PassiveCard cards={cards} today={TODAY} water={change.water ?? water} sauna={sauna} stressLevel={change.stressLevel} onOpenStress={onOpenStress} onAdjust={jest.fn()} />
        </ThemeProvider>,
    );
    await act(async () => undefined);
    return screen;
};
const isOn = (screen: Awaited<ReturnType<typeof show>>, card: TrackingChoiceCard): boolean => screen.getByTestId(`passive-${card}`).props.accessibilityState.checked;

describe('the card that goes by itself (#612)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(loadIsMissed).mockResolvedValue(false);
        jest.mocked(loadStepsDays).mockResolvedValue({});
        jest.mocked(loadTick).mockResolvedValue(null);
    });

    it('takes a tick away at once and asks how many steps it was; a second tap puts it back', async () => {
        const screen = await show(['steps']);
        expect(isOn(screen, 'steps')).toBe(true);
        fireEvent.press(screen.getByTestId('passive-steps'));
        expect(saveIsMissed).toHaveBeenLastCalledWith(TODAY, 'steps', true);
        expect(isOn(screen, 'steps')).toBe(false);
        expect(screen.getByTestId('steps-sheet')).toBeTruthy();
        fireEvent.press(screen.getByTestId('steps-close'));
        fireEvent.press(screen.getByTestId('passive-steps'));
        expect(saveIsMissed).toHaveBeenLastCalledWith(TODAY, 'steps', false);
        expect(isOn(screen, 'steps')).toBe(true);
    });

    it('shows what was measured instead of the tick, and opens it again', async () => {
        jest.mocked(loadStepsDays).mockResolvedValue({ [TODAY]: { steps: 4200, cyclingMinutes: 0 } });
        const screen = await show(['steps']);
        expect(screen.getByTestId('passive-steps-value')).toBeTruthy();
        expect(isOn(screen, 'steps')).toBe(false);
        fireEvent.press(screen.getByTestId('passive-steps'));
        expect(saveIsMissed).not.toHaveBeenCalled();
        expect(screen.getByTestId('steps-sheet')).toBeTruthy();
    });

    it('asks how much water it was, in litres', async () => {
        const screen = await show(['water']);
        fireEvent.press(screen.getByTestId('passive-water'));
        expect(saveIsMissed).toHaveBeenLastCalledWith(TODAY, 'water', true);
        fireEvent.press(screen.getByTestId('water-amount-more'));
        expect(water.addGlass).toHaveBeenCalledTimes(1);
        screen.unmount();
        // Glasses from a time when the card was active count only once the tick is gone.
        const some = { ...water, glasses: 3 };
        expect((await show(['water'], { water: some })).queryByTestId('passive-water-value')).toBeNull();
        jest.mocked(loadIsMissed).mockResolvedValue(true);
        expect((await show(['water'], { water: some })).getByTestId('passive-water-value')).toBeTruthy();
    });

    it('asks nothing where it is only yes or no', async () => {
        const screen = await show(['contacts', 'smoking', 'sauna']);
        fireEvent.press(screen.getByTestId('passive-contacts'));
        expect(saveTick).toHaveBeenLastCalledWith(TODAY, 'contacts', false);
        expect(isOn(screen, 'contacts')).toBe(false);
        fireEvent.press(screen.getByTestId('passive-smoking'));
        expect(screen.getByTestId('passive-smoking-value')).toHaveTextContent('PassiveCard:smoked');
        fireEvent.press(screen.getByTestId('passive-sauna'));
        expect(sauna.toggle).toHaveBeenCalledTimes(1);
    });

    it('counts an ordinary day until the stress is rated', async () => {
        const screen = await show(['stress']);
        expect(screen.getByTestId('passive-stress-value')).toHaveTextContent('PassiveCard:usual');
        fireEvent.press(screen.getByTestId('passive-stress'));
        expect(onOpenStress).toHaveBeenCalledTimes(1);
        screen.unmount();
        expect((await show(['stress'], { stressLevel: 5 })).getByTestId('passive-stress-value')).toHaveTextContent('StressScale:level_5');
    });

    it('logs a drink, and goes by the usual bedtime', async () => {
        jest.mocked(loadBedtime).mockResolvedValue('23:00');
        const screen = await show(['alcohol', 'sleep']);
        expect(isOn(screen, 'sleep')).toBe(true);
        fireEvent.press(screen.getByTestId('passive-alcohol'));
        fireEvent.press(screen.getByTestId('alcohol-wine'));
        expect(addAlcoholDrink).toHaveBeenCalledWith(TODAY, expect.objectContaining({ drink: 'wine' }));
        expect(isOn(screen, 'alcohol')).toBe(false);
        jest.mocked(loadBedtime).mockResolvedValue(null);
        screen.unmount();
        expect(isOn(await show(['sleep']), 'sleep')).toBe(false);
    });
});
