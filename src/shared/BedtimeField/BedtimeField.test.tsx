import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { loadBedtime, saveBedtime } from '@core/storage';
import { ThemeProvider } from '@theme/ThemeContext';
import BedtimeField from './BedtimeField';

describe('BedtimeField (#566)', () => {
    it('shows the stored time and saves a new one, with or without a colon', async () => {
        jest.mocked(loadBedtime).mockResolvedValueOnce('23:00');
        const { getByTestId, getByText } = render(<ThemeProvider><BedtimeField /></ThemeProvider>);
        await act(async () => undefined);
        expect(getByTestId('bedtime').props.value).toBe('23:00');
        fireEvent.changeText(getByTestId('bedtime'), '2230');
        expect(saveBedtime).toHaveBeenLastCalledWith('22:30');
        jest.mocked(saveBedtime).mockClear();
        fireEvent.changeText(getByTestId('bedtime'), '2570');
        expect(getByText('BedtimeField:invalid')).toBeTruthy();
        expect(saveBedtime).not.toHaveBeenCalled();
        fireEvent.changeText(getByTestId('bedtime'), '');
        expect(saveBedtime).toHaveBeenLastCalledWith(null);
    });
});
