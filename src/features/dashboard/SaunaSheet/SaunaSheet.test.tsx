import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import SaunaSheet from './index';

describe('SaunaSheet (#433)', () => {
    it('changes the session and leads to the settings', () => {
        const sauna = { isOn: true, session: { minutes: 20, temperature: 90 }, extraGlasses: 2, reload: jest.fn(), toggle: jest.fn(), change: jest.fn() };
        const onOpenSettings = jest.fn();
        const { getByTestId } = render(
            <ThemeProvider><SaunaSheet visible sauna={sauna} onOpenSettings={onOpenSettings} onClose={jest.fn()} /></ThemeProvider>,
        );
        fireEvent.press(getByTestId('sauna-sheet-minutes-less'));
        expect(sauna.change).toHaveBeenCalledWith({ minutes: 15, temperature: 90 });
        fireEvent.press(getByTestId('sauna-sheet-settings'));
        expect(onOpenSettings).toHaveBeenCalled();
    });
});
