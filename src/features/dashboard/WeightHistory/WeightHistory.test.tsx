import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { AppState } from 'react-native';
import type { AppStateStatus } from 'react-native';
import { loadWeightHistory, saveWeightEntry } from '@core/storage';
import { ThemeProvider } from '@theme/ThemeContext';
import { toLocalISODate } from '@core/utils/dates';
import type * as ReactModule from 'react';
import WeightHistory from './WeightHistory';

// The section link navigates; the screen's loading still runs once on mount, as in jest.setup.js.
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => {
    const { useEffect } = jest.requireActual<typeof ReactModule>('react');
    return {
        useFocusEffect: (load: () => void | (() => void)) => {
            useEffect(() => {
                const cleanup = load();
                return typeof cleanup === 'function' ? cleanup : undefined;
            // Once on mount, as a screen is focused once in these tests.
            // eslint-disable-next-line react-hooks/exhaustive-deps
            }, []);
        },
        useNavigation: () => ({ navigate: mockNavigate }),
    };
});

const renderSection = (initialWeight = 0) =>
    render(<ThemeProvider><WeightHistory initialWeight={initialWeight} /></ThemeProvider>);

describe('WeightHistory', () => {
    afterEach(() => {
        jest.mocked(loadWeightHistory).mockResolvedValue({});
        jest.mocked(saveWeightEntry).mockClear();
    });

    it('shows the fallback weight and a hint while there are no weigh-ins', async () => {
        const { findByText, getByText } = renderSection(81);
        expect(await findByText(/^81/)).toBeTruthy();
        expect(getByText('WeightChart:noData')).toBeTruthy();
    });

    it('shows the latest weigh-in', async () => {
        const today = new Date();
        const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
        jest.mocked(loadWeightHistory).mockResolvedValue({
            [toLocalISODate(yesterday)]: { weight: 80.5, timestamp: '' },
            [toLocalISODate(today)]: { weight: 80, timestamp: '' },
        });
        const { findByText } = renderSection();
        expect(await findByText(/^80/)).toBeTruthy();
    });

    it('says what is missing for the chart, in the year view an entry from another month (#474)', async () => {
        const today = new Date();
        // Two weigh-ins in one month draw the month, but are one point of the year.
        const first = new Date(today.getFullYear(), today.getMonth(), 1);
        const second = new Date(today.getFullYear(), today.getMonth(), 2);
        jest.mocked(loadWeightHistory).mockResolvedValue({ [toLocalISODate(first)]: { weight: 80.5, timestamp: '' } });
        const { findByText, unmount } = renderSection();
        expect(await findByText('WeightChart:oneMoreMonth')).toBeTruthy();
        unmount();

        jest.mocked(loadWeightHistory).mockResolvedValue({
            [toLocalISODate(first)]: { weight: 80.5, timestamp: '' },
            [toLocalISODate(second)]: { weight: 80, timestamp: '' },
        });
        const again = renderSection();
        await again.findByText(/^80/);
        expect(again.queryByText('WeightChart:oneMoreMonth')).toBeNull();
        fireEvent.press(again.getByText('WeightHistory:year'));
        expect(again.getByText('WeightChart:oneMoreYear')).toBeTruthy();
    });

    it('logs a weight for today through the dialog', async () => {
        const { getByText, getByLabelText } = renderSection();
        await waitFor(() => expect(loadWeightHistory).toHaveBeenCalled());
        fireEvent.press(getByText('WeightHistory:currentWeight'));
        fireEvent.changeText(getByLabelText('WeightField:weight'), '79,4');
        fireEvent.press(getByText('common:save'));
        await waitFor(() => expect(saveWeightEntry).toHaveBeenCalledWith(toLocalISODate(new Date()), 79.4));
    });

    it("opens the dialog with today's saved weight, e.g. one imported from Apple Health", async () => {
        jest.mocked(loadWeightHistory).mockResolvedValue({
            [toLocalISODate(new Date())]: { weight: 98.3, timestamp: '' },
        });
        const { findByText, getByText, getByLabelText } = renderSection();
        await findByText(/^98.3/);
        fireEvent.press(getByText('WeightHistory:currentWeight'));
        expect(getByLabelText('WeightField:weight').props.value).toBe('98.3');
    });

    it('reloads when the app comes back to the foreground, and once more a little later', async () => {
        let emitChange: (state: AppStateStatus) => void = () => undefined;
        const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
            emitChange = listener as (state: AppStateStatus) => void;
            return { remove: jest.fn() };
        });
        const { findByText } = renderSection();
        await findByText('WeightChart:noData');
        jest.useFakeTimers();
        try {
            const loadsBefore = jest.mocked(loadWeightHistory).mock.calls.length;
            jest.mocked(loadWeightHistory).mockResolvedValue({
                [toLocalISODate(new Date())]: { weight: 98.3, timestamp: '' },
            });
            await act(async () => { emitChange('active'); });
            expect(jest.mocked(loadWeightHistory).mock.calls.length).toBe(loadsBefore + 1);
            await act(async () => { jest.advanceTimersByTime(10000); });
            expect(jest.mocked(loadWeightHistory).mock.calls.length).toBe(loadsBefore + 2);
        } finally {
            jest.useRealTimers();
            spy.mockRestore();
        }
        expect(await findByText(/^98.3/)).toBeTruthy();
    });

    it('opens the page with every weigh-in from the section link', async () => {
        const { getByTestId } = renderSection();
        await waitFor(() => expect(loadWeightHistory).toHaveBeenCalled());
        fireEvent.press(getByTestId('weight-adjust'));
        expect(mockNavigate).toHaveBeenCalledWith('WeightLog');
    });
});
