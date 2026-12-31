import React from 'react';
import type { ReactElement } from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { importHealthSteps } from '@core/healthImport';
import { AUTO_SAVE_DELAY_MS } from '@core/constants';
import { loadStepsDays, saveStepsDay } from '@core/storage';
import { ThemeProvider } from '@theme/ThemeContext';
import StepsCard, { StepsTile } from './index';

jest.mock('@core/healthImport', () => ({ importHealthSteps: jest.fn(() => Promise.resolve(0)) }));

const TODAY = '2026-12-22';
const show = async (ui: ReactElement) => {
    const screen = render(<ThemeProvider>{ui}</ThemeProvider>);
    await act(async () => { await Promise.resolve(); });
    return screen;
};

describe('the steps on Start (#542)', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.clearAllMocks();
        jest.mocked(loadStepsDays).mockResolvedValue({ [TODAY]: { steps: 5200, cyclingMinutes: 0 }, '2026-12-21': { steps: 9000, cyclingMinutes: 0 } });
    });
    afterEach(() => jest.useRealTimers());

    it('says what is missing as steps or cycling, until the goal is reached', async () => {
        const { getByTestId, queryByTestId } = await show(<StepsCard today={TODAY} onOpenSettings={jest.fn()} />);
        expect(getByTestId('steps-missing')).toHaveTextContent('StepsCard:missing');
        expect(queryByTestId('steps-cycled')).toBeNull();
        fireEvent.press(getByTestId('steps-enter'));
        fireEvent.changeText(getByTestId('cycling-input'), '20');
        await act(async () => { jest.advanceTimersByTime(AUTO_SAVE_DELAY_MS); });
        expect(saveStepsDay).toHaveBeenCalledWith(TODAY, { steps: 5200, cyclingMinutes: 20 });
        expect(getByTestId('steps-missing')).toHaveTextContent('StepsCard:reached');
        expect(getByTestId('steps-cycled')).toBeTruthy();
    });

    it('opens another day with its own numbers, and keeps a change when the day is switched at once', async () => {
        const { getByTestId } = await show(<StepsCard today={TODAY} onOpenSettings={jest.fn()} />);
        fireEvent.press(getByTestId('steps-day-2026-12-21'));
        expect(getByTestId('steps-input').props.value).toBe('9000');
        fireEvent.changeText(getByTestId('steps-input'), '9.500');
        await act(async () => { fireEvent.press(getByTestId('steps-chip-6')); });
        expect(getByTestId('steps-input').props.value).toBe('5200');
        expect(jest.mocked(saveStepsDay).mock.calls).toEqual([['2026-12-21', { steps: 9500, cyclingMinutes: 0 }]]);
    });

    it('follows Apple Health in the open sheet, so saving the cycling does not put the old steps back (#546)', async () => {
        let arrive: (changed: number) => void = () => undefined;
        jest.mocked(importHealthSteps).mockReturnValue(new Promise(resolve => { arrive = resolve; }));
        const { getByTestId } = await show(<StepsCard today={TODAY} onOpenSettings={jest.fn()} />);
        fireEvent.press(getByTestId('steps-enter'));
        expect(getByTestId('steps-input').props.value).toBe('5200');
        jest.mocked(loadStepsDays).mockResolvedValue({ [TODAY]: { steps: 6100, cyclingMinutes: 0 } });
        await act(async () => { arrive(1); for (let turn = 0; turn < 10; turn++) await Promise.resolve(); });
        expect(getByTestId('steps-input').props.value).toBe('6100');
        fireEvent.changeText(getByTestId('cycling-input'), '20');
        await act(async () => { jest.advanceTimersByTime(AUTO_SAVE_DELAY_MS); });
        expect(saveStepsDay).toHaveBeenLastCalledWith(TODAY, { steps: 6100, cyclingMinutes: 20 });
        jest.mocked(importHealthSteps).mockResolvedValue(0);
    });

    it('does not save a number that is none', async () => {
        const { getByTestId } = await show(<StepsCard today={TODAY} onOpenSettings={jest.fn()} />);
        fireEvent.press(getByTestId('steps-enter'));
        fireEvent.changeText(getByTestId('steps-input'), '999999');
        await act(async () => { jest.advanceTimersByTime(AUTO_SAVE_DELAY_MS); });
        expect(getByTestId('auto-save-problem')).toBeTruthy();
        expect(saveStepsDay).not.toHaveBeenCalled();
    });

    it('comes as a tile that opens the same sheet', async () => {
        const { getByTestId, getByText } = await show(<StepsTile today={TODAY} />);
        expect(getByText('StepsCard:missingShort')).toBeTruthy();
        fireEvent.press(getByTestId('steps-tile'));
        expect(getByTestId('steps-input').props.value).toBe('5200');
    });
});
