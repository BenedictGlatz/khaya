import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import WeightInputModal from './WeightInputModal';

const renderDialog = () => {
    const onSave = jest.fn();
    const onClose = jest.fn();
    const screen = render(
        <ThemeProvider><WeightInputModal visible onSave={onSave} onClose={onClose} /></ThemeProvider>,
    );
    return { ...screen, onSave, onClose };
};

describe('WeightInputModal', () => {
    it('names an invalid weight instead of saving', () => {
        const { getByText, getByLabelText, onSave } = renderDialog();
        fireEvent.changeText(getByLabelText('WeightInputModal:weight'), 'abc');
        fireEvent.press(getByText('common:save'));
        expect(getByText('WeightInputModal:invalidWeight')).toBeTruthy();
        expect(onSave).not.toHaveBeenCalled();
    });

    it('saves a weight for a typed past date', () => {
        const { getByText, getByLabelText, onSave, onClose } = renderDialog();
        fireEvent.press(getByText('WeightInputModal:otherDate'));
        fireEvent.changeText(getByLabelText('WeightInputModal:dateFormat'), '1.3.2024');
        fireEvent.changeText(getByLabelText('WeightInputModal:weight'), '78.2');
        fireEvent.press(getByText('common:save'));
        expect(onSave).toHaveBeenCalledWith('2024-03-01', 78.2);
        expect(onClose).toHaveBeenCalled();
    });

    it('names an impossible date instead of saving', () => {
        const { getByText, getByLabelText, onSave } = renderDialog();
        fireEvent.press(getByText('WeightInputModal:otherDate'));
        fireEvent.changeText(getByLabelText('WeightInputModal:dateFormat'), '31.02.2024');
        fireEvent.changeText(getByLabelText('WeightInputModal:weight'), '78');
        fireEvent.press(getByText('common:save'));
        expect(getByText('WeightInputModal:invalidDate')).toBeTruthy();
        expect(onSave).not.toHaveBeenCalled();
    });
});
