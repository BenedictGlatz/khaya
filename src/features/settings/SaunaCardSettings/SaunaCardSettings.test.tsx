import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { saveSaunaDay, saveSaunaWeekdays, saveUsualSauna } from '@core/storage';
import SaunaCardSettings from './index';

const renderSettings = async () => {
    const view = render(<ThemeProvider><SaunaCardSettings /></ThemeProvider>);
    await act(async () => undefined);
    return view;
};

describe('SaunaCardSettings', () => {
    beforeEach(() => jest.clearAllMocks());

    it('keeps the usual session (#433)', async () => {
        const { getByTestId } = await renderSettings();
        fireEvent.press(getByTestId('usual-sauna-minutes-less'));
        expect(saveUsualSauna).toHaveBeenLastCalledWith({ minutes: 15, temperature: 90 });
    });

    it('picks the weekly sauna days (#399)', async () => {
        const { getByTestId } = await renderSettings();
        fireEvent.press(getByTestId('sauna-weekday-wed'));
        fireEvent.press(getByTestId('sauna-weekday-sun'));
        expect(saveSaunaWeekdays).toHaveBeenLastCalledWith([0, 3]);
        fireEvent.press(getByTestId('sauna-weekday-sun'));
        expect(saveSaunaWeekdays).toHaveBeenLastCalledWith([3]);
    });

    it('lets today follow its weekday again when that is changed (#426)', async () => {
        const { getByTestId } = await renderSettings();
        const weekdays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
        const today = new Date().getDay();
        fireEvent.press(getByTestId(`sauna-weekday-${weekdays[(today + 1) % 7]}`));
        expect(saveSaunaDay).not.toHaveBeenCalled();
        fireEvent.press(getByTestId(`sauna-weekday-${weekdays[today]}`));
        expect(saveSaunaDay).toHaveBeenCalledWith(expect.any(String), null);
    });
});
