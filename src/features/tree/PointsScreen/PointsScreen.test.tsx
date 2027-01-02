import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { refreshDayPoints } from '@core/dayPoints';
import { dayScore, readParts, storedPartsOf } from '@core/score';
import { goodDay } from '@core/score/scoreExamples.test-helper';
import { loadDayParts, loadTreeRecords } from '@core/storage';
import { addDays, toLocalISODate } from '@core/utils/dates';
import type { RootScreenProps } from '@navigation/types';
import { ThemeProvider } from '@theme/ThemeContext';
import PointsScreen from './PointsScreen';

jest.mock('@core/dayPoints', () => ({ refreshDayPoints: jest.fn() }));

// The middle of a month, so that the days before it are in the same one.
const NOW = new Date(2027, 1, 15, 12);
const day = (back: number): string => toLocalISODate(addDays(NOW, -back));
const show = async () => {
    const navigation = { goBack: jest.fn() };
    const props = { navigation, route: { key: 'points', name: 'Points' } } as unknown as RootScreenProps<'Points'>;
    const screen = render(<ThemeProvider><PointsScreen {...props} /></ThemeProvider>);
    await act(async () => { for (let turn = 0; turn < 5; turn++) await Promise.resolve(); });
    return screen;
};

describe('PointsScreen (#563)', () => {
    beforeEach(() => {
        // Only the date is fixed.
        jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'setInterval', 'queueMicrotask', 'performance', 'requestAnimationFrame'] });
        jest.mocked(loadTreeRecords).mockResolvedValue({
            plantings: { phone: { seed: 'moon', plantedAt: new Date(2027, 0, 20, 9).toISOString() } }, waterings: {},
            points: { [day(0)]: 100, [day(9)]: 60 },
        });
        jest.mocked(refreshDayPoints).mockResolvedValue({});
        jest.mocked(loadDayParts).mockResolvedValue({ [day(0)]: readParts(storedPartsOf(dayScore(goodDay()))) ?? [] });
    });
    afterEach(() => jest.useRealTimers());

    it('shows today with what its points consist of, and an older day without', async () => {
        const { getByTestId, queryByTestId } = await show();
        expect(getByTestId('points-day-number')).toHaveTextContent('100');
        expect(getByTestId('points-part-training')).toBeTruthy();
        expect(getByTestId('points-part-sleep')).toBeTruthy();
        expect(getByTestId('points-help')).toBeTruthy();
        fireEvent.press(getByTestId(`points-${day(9)}`));
        expect(getByTestId('points-day-number')).toHaveTextContent('60');
        expect(queryByTestId('points-part-training')).toBeNull();
        expect(getByTestId('points-note')).toHaveTextContent('PointsScreen:noParts');
    });

    it('turns back to the month of the planting, and no further', async () => {
        const { getByTestId, queryByTestId } = await show();
        expect(getByTestId('points-next').props.accessibilityState).toEqual({ disabled: true });
        fireEvent.press(getByTestId('points-previous'));
        expect(getByTestId('points-2027-01-20')).toBeTruthy();
        expect(queryByTestId(`points-${day(0)}`)).toBeNull();
        expect(getByTestId('points-previous').props.accessibilityState).toEqual({ disabled: true });
    });

    it('adds the month up by where the points came from, and says what did not count', async () => {
        const good = [{ key: 'food', points: 25, max: 25 }, { key: 'steps', points: 75, max: 75 }] as const;
        // Nothing was credited on the second day, whatever its parts give.
        jest.mocked(loadDayParts).mockResolvedValue({ [day(0)]: [...good], [day(1)]: [...good] });
        const { getByTestId } = await show();
        expect(getByTestId('points-month-sum-number')).toHaveTextContent('100');
        expect(getByTestId('points-lost')).toBeTruthy();
        expect(getByTestId('points-open-tree')).toBeTruthy();
    });
});
