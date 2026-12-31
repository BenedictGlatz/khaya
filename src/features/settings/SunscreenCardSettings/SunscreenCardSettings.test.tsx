import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { loadSunscreenMonths, saveSunscreenMonths } from '@core/storage';
import { ThemeProvider } from '@theme/ThemeContext';
import SunscreenCardSettings from './SunscreenCardSettings';

describe('SunscreenCardSettings', () => {
    it('chooses the months the card is on Start (#557)', async () => {
        jest.mocked(loadSunscreenMonths).mockResolvedValueOnce([4, 5]);
        const { getByTestId } = render(<ThemeProvider><SunscreenCardSettings /></ThemeProvider>);
        await act(async () => undefined);
        fireEvent.press(getByTestId('sunscreen-month-sep'));
        expect(saveSunscreenMonths).toHaveBeenLastCalledWith([4, 5, 9]);
        fireEvent.press(getByTestId('sunscreen-month-apr'));
        expect(saveSunscreenMonths).toHaveBeenLastCalledWith([5, 9]);
    });
});
