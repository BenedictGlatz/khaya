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
    it("starts with today's saved weight, and empty without one", () => {
        const withWeight = render(
            <ThemeProvider><WeightInputModal visible todayWeight={98.3} onSave={jest.fn()} onClose={jest.fn()} /></ThemeProvider>,
        );
        expect(withWeight.getByLabelText('WeightInputModal:weight').props.value).toBe('98.3');
        withWeight.unmount();

        const { getByLabelText } = renderDialog();
        expect(getByLabelText('WeightInputModal:weight').props.value).toBe('');
    });

    it('saves a corrected weight for today', () => {
        const onSave = jest.fn();
        const { getByText, getByLabelText } = render(
            <ThemeProvider><WeightInputModal visible todayWeight={98.3} onSave={onSave} onClose={jest.fn()} /></ThemeProvider>,
        );
        fireEvent.changeText(getByLabelText('WeightInputModal:weight'), '88,5');
        fireEvent.press(getByText('common:save'));
        expect(onSave).toHaveBeenCalledWith(expect.any(String), 88.5);
    });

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

    it('steps from the last weigh-in with − and +, and names it below', () => {
        const onSave = jest.fn();
        const { getByTestId, getByText, getByLabelText } = render(
            <ThemeProvider>
                <WeightInputModal visible lastEntry={{ date: '2026-12-18', weight: 95.6 }} onSave={onSave} onClose={jest.fn()} />
            </ThemeProvider>,
        );
        expect(getByText('WeightInputModal:last')).toBeTruthy();
        fireEvent.press(getByTestId('weight-less'));
        fireEvent.press(getByTestId('weight-less'));
        expect(getByLabelText('WeightInputModal:weight').props.value).toBe('95.4');
        fireEvent.press(getByTestId('weight-more'));
        fireEvent.press(getByText('common:save'));
        expect(onSave).toHaveBeenCalledWith(expect.any(String), 95.5);
    });
});
