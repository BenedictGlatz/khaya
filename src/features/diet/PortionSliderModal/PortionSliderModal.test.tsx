import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import type { MealPlanEntry } from '@core/storage/types';
import PortionSliderModal from './PortionSliderModal';

const bolognese: MealPlanEntry = {
    entryId: 'e1', dishId: 5, dishName: 'Bolognese', servings: 4, servingsEaten: 1,
    calories: 800, protein: 40, carbs: 90, fat: 25, price: 2, consumedAt: null,
};

const renderModal = (meal: MealPlanEntry | null, onSave = jest.fn(), onClose = jest.fn()) => render(
    <ThemeProvider><PortionSliderModal meal={meal} onSave={onSave} onClose={onClose} /></ThemeProvider>,
);

describe('PortionSliderModal', () => {
    it('starts at the meal\'s portions with its nutrition', () => {
        const { getByTestId, getByText } = renderModal(bolognese);
        expect(getByTestId('portion-value').props.children.join('')).toBe('1x');
        expect(getByText('PortionSliderModal:kcalProtein')).toBeTruthy();
    });

    it('steps by 0.1 with the buttons and saves the chosen portions', () => {
        const onSave = jest.fn();
        const { getByLabelText, getByText, getByTestId } = renderModal(bolognese, onSave);
        fireEvent.press(getByLabelText('PortionSliderModal:fewer'));
        fireEvent.press(getByLabelText('PortionSliderModal:fewer'));
        fireEvent.press(getByLabelText('PortionSliderModal:fewer'));
        fireEvent.press(getByLabelText('PortionSliderModal:more'));
        expect(getByTestId('portion-value').props.children.join('')).toBe('0.8x');
        fireEvent.press(getByText('common:save'));
        expect(onSave).toHaveBeenCalledWith(0.8);
    });

    it('closes without saving on Cancel', () => {
        const onSave = jest.fn();
        const onClose = jest.fn();
        const { getByText } = renderModal(bolognese, onSave, onClose);
        fireEvent.press(getByText('common:cancel'));
        expect(onClose).toHaveBeenCalled();
        expect(onSave).not.toHaveBeenCalled();
    });

    it('shows nothing while no meal is open', () => {
        expect(renderModal(null).queryByTestId('portion-value')).toBeNull();
    });
});
