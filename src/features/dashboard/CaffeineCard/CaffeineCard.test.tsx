import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import CaffeineCard from './CaffeineCard';

const renderCard = (mgInBody: number, bedtime: Date | null, handlers = { onAdd: jest.fn(), onOpenSettings: jest.fn() }, rising = false) => render(
    <ThemeProvider>
        <CaffeineCard mgInBody={mgInBody} rising={rising} bedtime={bedtime} intakes={[]} now={new Date()} settings={{ halfLifeHours: 5, thresholdMg: 35 }} {...handlers} />
    </ThemeProvider>,
);

describe('CaffeineCard', () => {
    it('names the bedtime, or says the caffeine is low enough (#332)', () => {
        expect(renderCard(80, new Date()).getByTestId('caffeine-bedtime')).toHaveTextContent('CaffeineCard:bedFrom');
        expect(renderCard(10, null).getByTestId('caffeine-bedtime')).toHaveTextContent('CaffeineCard:bedAnyTime');
    });

    it('shows the curve while there is caffeine in the body (#391)', () => {
        expect(renderCard(80, new Date()).getByTestId('caffeine-chart')).toBeTruthy();
        expect(renderCard(0, null).queryByTestId('caffeine-chart')).toBeNull();
    });

    it('shows the curve right after an intake too, and says that it still rises (#397)', () => {
        const { getByTestId, getByText } = renderCard(0, new Date(), undefined, true);
        expect(getByTestId('caffeine-chart')).toBeTruthy();
        expect(getByText('CaffeineCard:rising')).toBeTruthy();
    });

    it('opens the sheet and the settings', () => {
        const handlers = { onAdd: jest.fn(), onOpenSettings: jest.fn() };
        const { getByTestId } = renderCard(0, null, handlers);
        fireEvent.press(getByTestId('caffeine-add'));
        expect(handlers.onAdd).toHaveBeenCalledTimes(1);
        fireEvent.press(getByTestId('caffeine-settings'));
        expect(handlers.onOpenSettings).toHaveBeenCalledTimes(1);
    });
});
