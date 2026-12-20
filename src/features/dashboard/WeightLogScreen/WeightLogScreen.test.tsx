import React from 'react';
import { Alert } from 'react-native';
import type { AlertButton } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { deleteWeightEntry, loadWeightHistory, saveWeightEntry } from '@core/storage';
import { ThemeProvider } from '@theme/ThemeContext';
import WeightLogScreen from './WeightLogScreen';

const HISTORY = {
    '2026-11-30': { weight: 98, timestamp: '2026-11-30T07:00:00.000Z' },
    '2026-12-13': {
        weight: 95, timestamp: '2026-12-13T07:00:00.000Z', source: 'manual' as const, bodyFat: { percent: 21.5, source: 'tape' as const },
    },
    '2026-12-18': { weight: 95.6, timestamp: '2026-12-18T07:00:00.000Z', source: 'health' as const },
};

const renderScreen = () => render(
    <ThemeProvider>
        <WeightLogScreen {...({ navigation: { goBack: jest.fn() }, route: { key: 'WeightLog', name: 'WeightLog' } } as unknown as React.ComponentProps<typeof WeightLogScreen>)} />
    </ThemeProvider>,
);

describe('WeightLogScreen', () => {
    beforeEach(() => {
        jest.mocked(loadWeightHistory).mockResolvedValue(HISTORY);
        jest.mocked(saveWeightEntry).mockClear();
        jest.mocked(deleteWeightEntry).mockClear();
    });
    afterEach(() => {
        jest.mocked(loadWeightHistory).mockResolvedValue({});
    });

    it('lists the weigh-ins by month, newest first, with where each came from', async () => {
        const { findByTestId, getAllByText, getByText } = renderScreen();
        const december = await findByTestId('weight-log-month-2026-12');
        expect(december).toHaveTextContent(/common:weekday_fri, 18\.12\..*WeighInRow:health.*common:weekday_sun, 13\.12\..*WeighInRow:manual/);
        expect(getByText('common:monthLong_nov 2026')).toBeTruthy();
        // A weigh-in from before #259 has no source and counts as typed in.
        expect(getAllByText('WeighInRow:manual')).toHaveLength(2);
    });

    it('corrects a weigh-in, keeping where it came from', async () => {
        const { findByTestId, getByTestId } = renderScreen();
        fireEvent.press(await findByTestId('weigh-in-edit-2026-12-18'));
        fireEvent.press(getByTestId('weight-more'));
        await act(async () => {
            fireEvent.press(getByTestId('weigh-in-sheet-save'));
        });
        expect(saveWeightEntry).toHaveBeenCalledWith('2026-12-18', 95.7, 'health', null);
        expect(deleteWeightEntry).not.toHaveBeenCalled();
    });

    it('shows the body fat of a day, and keeps where it came from while it is not changed (#319)', async () => {
        const { findByTestId, getByTestId } = renderScreen();
        expect(await findByTestId('weigh-in-body-fat-2026-12-13')).toHaveTextContent('· WeighInRow:bodyFat');
        fireEvent.press(getByTestId('weigh-in-edit-2026-12-13'));
        expect(getByTestId('weigh-in-body-fat').props.value).toBe('21.5');
        await act(async () => {
            fireEvent.press(getByTestId('weigh-in-sheet-save'));
        });
        expect(saveWeightEntry).toHaveBeenCalledWith('2026-12-13', 95, 'manual', { percent: 21.5, source: 'tape' });
    });

    it('takes the body fat the calculator worked out, as measured with the tape (#319)', async () => {
        const { findByTestId, getByTestId } = renderScreen();
        fireEvent.press(await findByTestId('weigh-in-edit-2026-12-18'));
        fireEvent.press(getByTestId('weigh-in-calculate-body-fat'));
        fireEvent.changeText(getByTestId('body-fat-height'), '180');
        fireEvent.changeText(getByTestId('body-fat-neck'), '38');
        fireEvent.changeText(getByTestId('body-fat-waist'), '85');
        fireEvent.press(getByTestId('body-fat-apply'));
        expect(getByTestId('weigh-in-body-fat').props.value).toBe('16.1');
        await act(async () => {
            fireEvent.press(getByTestId('weigh-in-sheet-save'));
        });
        expect(saveWeightEntry).toHaveBeenCalledWith('2026-12-18', 95.6, 'health', { percent: 16.1, source: 'tape' });
    });

    it('names a weight that is none instead of saving', async () => {
        const { findByTestId, getByTestId, getByText } = renderScreen();
        fireEvent.press(await findByTestId('weigh-in-edit-2026-12-13'));
        fireEvent.changeText(getByTestId('weight-input'), 'abc');
        await act(async () => {
            fireEvent.press(getByTestId('weigh-in-sheet-save'));
        });
        expect(getByText('WeighInSheet:invalidWeight')).toBeTruthy();
        expect(saveWeightEntry).not.toHaveBeenCalled();
    });

    it('deletes a weigh-in after asking', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { findByTestId } = renderScreen();
        fireEvent.press(await findByTestId('weigh-in-delete-2026-12-13'));
        expect(deleteWeightEntry).not.toHaveBeenCalled();
        const buttons = alertSpy.mock.calls[0]?.[2] as AlertButton[];
        await act(async () => {
            buttons.find(button => button.style === 'destructive')?.onPress?.();
        });
        await waitFor(() => expect(deleteWeightEntry).toHaveBeenCalledWith('2026-12-13'));
        alertSpy.mockRestore();
    });

    it('invites the first weigh-in while there is none', async () => {
        jest.mocked(loadWeightHistory).mockResolvedValue({});
        const { findByText } = renderScreen();
        expect(await findByText('WeightLogScreen:emptyTitle')).toBeTruthy();
    });
});
