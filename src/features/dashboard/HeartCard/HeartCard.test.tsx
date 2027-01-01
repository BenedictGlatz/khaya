import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { importHealthHeart } from '@core/healthImport';
import { loadHeartDays, loadTrainingSplits, loadWorkouts, recordPlanVersion, saveRestingPulse } from '@core/storage';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { HeartDay } from '@core/utils/heart';
import type { PlanVersion, Workout } from '@core/training';
import { ThemeProvider } from '@theme/ThemeContext';
import HeartCard, { HeartTile } from './index';

jest.mock('@core/healthImport', () => ({ importHealthHeart: jest.fn(() => Promise.resolve(0)) }));
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual<object>('@react-navigation/native'), useNavigation: () => ({ navigate: mockNavigate }),
    useFocusEffect: (run: () => void) => jest.requireActual<typeof React>('react').useEffect(run, [run]),
}));

const TODAY = '2026-12-31';
const back = (days: number): string => toLocalISODate(addDays(fromLocalISODate(TODAY), -days));
const nights = (pulse: number, count = 40): Record<string, HeartDay> =>
    Object.fromEntries(Array.from({ length: count }, (_unused, index) => [back(index), { sleepPulse: pulse, restingPulse: null, cardio: null }]));

// A training a day for the last ten days, of which some were done.
const trained = (done: number): void => {
    const day = { id: 'a', name: 'A', weekdays: [0, 1, 2, 3, 4, 5, 6], restAfter: undefined, sameDay: undefined };
    const plan = { id: 'p', createdAt: back(9), rhythm: undefined, rhythmFrom: undefined, unitOrder: undefined, days: [day] };
    jest.mocked(recordPlanVersion).mockResolvedValue([{ from: back(9), plan }] as unknown as PlanVersion[]);
    jest.mocked(loadWorkouts).mockResolvedValue(Array.from({ length: done }, (_unused, index): Workout =>
        ({ id: String(index), date: back(index), startedAt: `${back(index)}T10:00:00Z`, endedAt: `${back(index)}T11:00:00Z`, dayId: 'a', dayName: 'A', exercises: [] })));
};
const show = async (ui = <HeartCard today={TODAY} />) => {
    const screen = render(<ThemeProvider>{ui}</ThemeProvider>);
    await act(async () => { for (let turn = 0; turn < 8; turn++) await Promise.resolve(); });
    return screen;
};

describe('the heart card (#556)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(loadTrainingSplits).mockResolvedValue([]);
        trained(8);
    });

    it('names the good range, and shows how regularly was trained with what the mark is for', async () => {
        jest.mocked(loadHeartDays).mockResolvedValue({ ...nights(56), [back(70)]: { sleepPulse: null, restingPulse: null, cardio: 42 }, [TODAY]: { sleepPulse: 56, restingPulse: null, cardio: 44 } });
        const { getByTestId, queryByTestId } = await show();
        expect(getByTestId('heart-pulse')).toHaveTextContent('56');
        expect(getByTestId('heart-level')).toHaveTextContent('HeartCard:good');
        expect(getByTestId('heart-cardio')).toHaveTextContent('44');
        expect(getByTestId('heart-training-hint')).toHaveTextContent('HeartCard:regular');
        expect(queryByTestId('heart-note')).toBeNull();
        // The nights come from the watch, so there is nothing to type.
        expect(queryByTestId('heart-resting')).toBeNull();
    });

    it('leads to the training above the range, but only who does not train regularly', async () => {
        jest.mocked(loadHeartDays).mockResolvedValue(nights(67));
        trained(7);
        const irregular = await show();
        expect(irregular.getByTestId('heart-level')).toHaveTextContent('HeartCard:high');
        expect(irregular.getByTestId('heart-training-hint')).toHaveTextContent('HeartCard:irregular');
        fireEvent.press(irregular.getByTestId('heart-to-training'));
        expect(mockNavigate).toHaveBeenCalledWith('Training');
        irregular.unmount();
        trained(8);
        const regular = await show();
        expect(regular.getByTestId('heart-note')).toHaveTextContent('HeartCard:highRegularTitle');
        expect(regular.queryByTestId('heart-to-training')).toBeNull();
    });

    it('takes a pulse counted by hand without a watch, and leaves the training out without a plan', async () => {
        jest.mocked(loadHeartDays).mockResolvedValue({});
        jest.mocked(recordPlanVersion).mockResolvedValue([]);
        const { getByTestId, queryByTestId } = await show();
        expect(getByTestId('heart-note')).toHaveTextContent('HeartCard:none');
        expect(queryByTestId('heart-training')).toBeNull();
        fireEvent.changeText(getByTestId('heart-resting'), '6');
        expect(saveRestingPulse).not.toHaveBeenCalled();
        fireEvent.changeText(getByTestId('heart-resting'), '64');
        expect(saveRestingPulse).toHaveBeenLastCalledWith(TODAY, 64);
        expect(getByTestId('heart-level')).toHaveTextContent('HeartCard:measuring');
        fireEvent.changeText(getByTestId('heart-resting'), '');
        expect(saveRestingPulse).toHaveBeenLastCalledWith(TODAY, null);
    });

    it('is a tile with the same in a sheet, and shows what Apple Health sends', async () => {
        jest.mocked(loadHeartDays).mockResolvedValueOnce({}).mockResolvedValue(nights(58, 10));
        jest.mocked(importHealthHeart).mockResolvedValueOnce(10);
        const { getByText, getByTestId } = await show(<HeartTile today={TODAY} />);
        expect(getByText('HeartCard:measuringShort')).toBeTruthy();
        fireEvent.press(getByTestId('heart-tile'));
        expect(getByTestId('heart-pulse')).toHaveTextContent('58');
    });
});
