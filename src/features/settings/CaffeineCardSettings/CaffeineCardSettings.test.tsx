import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { loadCaffeineSettings, saveCaffeineSettings } from '@core/storage';
import CaffeineCardSettings from './CaffeineCardSettings';

describe('CaffeineCardSettings', () => {
    it('starts from the stored settings and saves each step (#332)', async () => {
        jest.mocked(loadCaffeineSettings).mockResolvedValueOnce({ halfLifeHours: 6, thresholdMg: 95 });
        const { getByTestId } = render(<ThemeProvider><CaffeineCardSettings /></ThemeProvider>);
        await waitFor(() => expect(getByTestId('caffeine-threshold')).toHaveTextContent(/95/));
        fireEvent.press(getByTestId('caffeine-half-life-less'));
        expect(saveCaffeineSettings).toHaveBeenLastCalledWith({ halfLifeHours: 5.5, thresholdMg: 95 });
        fireEvent.press(getByTestId('caffeine-threshold-more'));
        expect(saveCaffeineSettings).toHaveBeenLastCalledWith({ halfLifeHours: 5.5, thresholdMg: 100 });
        // At the upper limit now.
        fireEvent.press(getByTestId('caffeine-threshold-more'));
        expect(saveCaffeineSettings).toHaveBeenCalledTimes(2);
    });
});
