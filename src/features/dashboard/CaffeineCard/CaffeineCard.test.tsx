import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import CaffeineCard from './CaffeineCard';

const renderCard = (mgInBody: number, bedtime: Date | null, handlers = { onAdd: jest.fn(), onOpenSettings: jest.fn() }) => render(
    <ThemeProvider>
        <CaffeineCard mgInBody={mgInBody} bedtime={bedtime} thresholdMg={35} {...handlers} />
    </ThemeProvider>,
);

describe('CaffeineCard', () => {
    it('names the bedtime, or says the caffeine is low enough (#332)', () => {
        expect(renderCard(80, new Date()).getByTestId('caffeine-bedtime')).toHaveTextContent('CaffeineCard:bedFrom');
        expect(renderCard(10, null).getByTestId('caffeine-bedtime')).toHaveTextContent('CaffeineCard:bedAnyTime');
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
