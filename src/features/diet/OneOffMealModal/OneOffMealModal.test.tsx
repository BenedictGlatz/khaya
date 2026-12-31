import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import OneOffMealModal from './OneOffMealModal';

const renderModal = (onSave = jest.fn(), onClose = jest.fn()) => render(
    <ThemeProvider><OneOffMealModal visible slotLabel="Lunch" onSave={onSave} onClose={onClose} /></ThemeProvider>,
);

describe('OneOffMealModal', () => {
    it('saves only once a name and the calories are given', () => {
        const onSave = jest.fn();
        const { getByTestId } = renderModal(onSave);
        fireEvent.press(getByTestId('one-off-save'));
        expect(onSave).not.toHaveBeenCalled();

        fireEvent.changeText(getByTestId('one-off-name'), 'Döner');
        fireEvent.changeText(getByTestId('one-off-calories'), '700');
        fireEvent.press(getByTestId('one-off-save'));
        expect(onSave).toHaveBeenCalledWith({ name: 'Döner', calories: 700, protein: 0, carbs: 0, fat: 0 });
    });

    it('keeps sugar that was typed and leaves the fibre unknown', () => {
        const onSave = jest.fn();
        const { getByTestId } = renderModal(onSave);
        fireEvent.changeText(getByTestId('one-off-name'), 'Cake');
        fireEvent.changeText(getByTestId('one-off-calories'), '400');
        fireEvent.changeText(getByTestId('one-off-sugar'), '32,5');
        fireEvent.press(getByTestId('one-off-save'));
        expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ sugarFibre: { sugar: { amount: 32.5, origin: 'typed' } } }));
    });

    it('closes without saving on Cancel', () => {
        const onSave = jest.fn();
        const onClose = jest.fn();
        const { getByText } = renderModal(onSave, onClose);
        fireEvent.press(getByText('common:cancel'));
        expect(onClose).toHaveBeenCalled();
        expect(onSave).not.toHaveBeenCalled();
    });
});
