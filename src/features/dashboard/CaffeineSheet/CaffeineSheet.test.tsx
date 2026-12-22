import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import type { CaffeineIntake } from '@core/calculations';
import CaffeineSheet from './CaffeineSheet';

const renderSheet = (intakes: CaffeineIntake[] = []) => {
    const handlers = { onAdd: jest.fn(), onRemove: jest.fn(), onClose: jest.fn() };
    const view = render(<ThemeProvider><CaffeineSheet visible intakes={intakes} {...handlers} /></ThemeProvider>);
    return { ...view, ...handlers };
};

describe('CaffeineSheet', () => {
    beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 11, 22, 15, 0) }));
    afterEach(() => jest.useRealTimers());

    it('logs a drink at the current time and closes (#332)', () => {
        const { getByTestId, onAdd, onClose } = renderSheet();
        expect(getByTestId('caffeine-time').props.value).toBe('15:00');
        fireEvent.press(getByTestId('caffeine-drink-coffee'));
        expect(onAdd).toHaveBeenCalledWith(new Date(2026, 11, 22, 15, 0), 90, 'coffee');
        expect(onClose).toHaveBeenCalled();
    });

    it('logs an own amount at an earlier time, and refuses one that is none', () => {
        const { getByTestId, getByText, onAdd } = renderSheet();
        fireEvent.changeText(getByTestId('caffeine-time'), '2330');
        expect(getByText('CaffeineSheet:yesterday')).toBeTruthy();
        fireEvent.press(getByTestId('caffeine-add-amount'));
        expect(getByText('CaffeineSheet:invalidAmount')).toBeTruthy();
        expect(onAdd).not.toHaveBeenCalled();
        fireEvent.changeText(getByTestId('caffeine-amount'), '120');
        fireEvent.press(getByTestId('caffeine-add-amount'));
        expect(onAdd).toHaveBeenCalledWith(new Date(2026, 11, 21, 23, 30), 120, undefined);
    });

    it('logs nothing without a readable time', () => {
        const { getByTestId, getByText, onAdd } = renderSheet();
        fireEvent.changeText(getByTestId('caffeine-time'), '99');
        expect(getByText('CaffeineSheet:invalidTime')).toBeTruthy();
        fireEvent.press(getByTestId('caffeine-drink-coffee'));
        expect(onAdd).not.toHaveBeenCalled();
    });

    it('deletes an entry', () => {
        const intake: CaffeineIntake = { id: 'a', at: new Date(2026, 11, 22, 8, 0).toISOString(), mg: 80, drink: 'espresso' };
        const { getByTestId, onRemove } = renderSheet([intake]);
        fireEvent.press(getByTestId('caffeine-remove-a'));
        expect(onRemove).toHaveBeenCalledWith(intake);
    });
});
