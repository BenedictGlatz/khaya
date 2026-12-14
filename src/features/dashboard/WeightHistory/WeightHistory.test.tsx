import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { loadWeightHistory, saveWeightEntry } from '@core/storage';
import { ThemeProvider } from '@theme/ThemeContext';
import { toLocalISODate } from '@core/utils/dates';
import WeightHistory from './WeightHistory';

const renderSection = (initialWeight = 0) =>
    render(<ThemeProvider><WeightHistory initialWeight={initialWeight} /></ThemeProvider>);

describe('WeightHistory', () => {
    afterEach(() => {
        jest.mocked(loadWeightHistory).mockResolvedValue({});
        jest.mocked(saveWeightEntry).mockClear();
    });

    it('shows the fallback weight and a hint while there are no weigh-ins', async () => {
        const { findByText, getByText } = renderSection(81);
        expect(await findByText('WeightHistory:weightKg')).toBeTruthy();
        expect(getByText('WeightChart:noData')).toBeTruthy();
    });

    it('shows the latest weigh-in with its change', async () => {
        const today = new Date();
        const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
        jest.mocked(loadWeightHistory).mockResolvedValue({
            [toLocalISODate(yesterday)]: { weight: 80.5, timestamp: '' },
            [toLocalISODate(today)]: { weight: 80, timestamp: '' },
        });
        const { findByText } = renderSection();
        expect(await findByText('-0.5')).toBeTruthy();
    });

    it('logs a weight for today through the dialog', async () => {
        const { getByText, getByLabelText } = renderSection();
        await waitFor(() => expect(loadWeightHistory).toHaveBeenCalled());
        fireEvent.press(getByText('WeightHistory:currentWeight'));
        fireEvent.changeText(getByLabelText('WeightInputModal:weight'), '79,4');
        fireEvent.press(getByText('common:save'));
        await waitFor(() => expect(saveWeightEntry).toHaveBeenCalledWith(toLocalISODate(new Date()), 79.4));
    });

    it("opens the dialog with today's saved weight, e.g. one imported from Apple Health", async () => {
        jest.mocked(loadWeightHistory).mockResolvedValue({
            [toLocalISODate(new Date())]: { weight: 98.3, timestamp: '' },
        });
        const { findByText, getByText, getByLabelText } = renderSection();
        await findByText('WeightHistory:weightKg');
        fireEvent.press(getByText('WeightHistory:currentWeight'));
        expect(getByLabelText('WeightInputModal:weight').props.value).toBe('98.3');
    });
});
