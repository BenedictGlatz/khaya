import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import type { SaunaState } from '@features/dashboard/useSauna';
import SaunaCard from './index';

const renderCard = (changes: Partial<SaunaState> = {}) => {
    const sauna: SaunaState = {
        isOn: true, session: { minutes: 20, temperature: 90 }, extraGlasses: 2, reload: jest.fn(), toggle: jest.fn(), change: jest.fn(), ...changes,
    };
    return { sauna, ...render(<ThemeProvider><SaunaCard sauna={sauna} onOpenSettings={jest.fn()} /></ThemeProvider>) };
};

describe('SaunaCard (#433)', () => {
    it('steps the time and the temperature', () => {
        const { getByTestId, sauna } = renderCard();
        fireEvent.press(getByTestId('sauna-minutes-more'));
        expect(sauna.change).toHaveBeenLastCalledWith({ minutes: 25, temperature: 90 });
        fireEvent.press(getByTestId('sauna-temperature-less'));
        expect(sauna.change).toHaveBeenLastCalledWith({ minutes: 20, temperature: 85 });
        expect(getByTestId('sauna-drink')).toBeTruthy();
    });

    it('is only a switch on a day without', () => {
        const { getByTestId, queryByTestId, sauna } = renderCard({ isOn: false, extraGlasses: 0 });
        expect(queryByTestId('sauna-minutes')).toBeNull();
        fireEvent(getByTestId('sauna-on'), 'valueChange', true);
        expect(sauna.toggle).toHaveBeenCalled();
    });
});
