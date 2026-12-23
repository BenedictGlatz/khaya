import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { toLocalISODate } from '@core/utils/dates';
import { playSound } from '@core/sound';
import WeightInputModal from './WeightInputModal';

jest.mock('@core/sound', () => ({ ...jest.requireActual<object>('@core/sound'), playSound: jest.fn(), playChoice: jest.fn() }));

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
        expect(withWeight.getByLabelText('WeightField:weight').props.value).toBe('98.3');
        withWeight.unmount();

        const { getByLabelText } = renderDialog();
        expect(getByLabelText('WeightField:weight').props.value).toBe('');
    });

    it('saves a corrected weight for today', () => {
        const onSave = jest.fn();
        const { getByText, getByLabelText } = render(
            <ThemeProvider><WeightInputModal visible todayWeight={98.3} onSave={onSave} onClose={jest.fn()} /></ThemeProvider>,
        );
        fireEvent.changeText(getByLabelText('WeightField:weight'), '88,5');
        fireEvent.press(getByText('common:save'));
        expect(onSave).toHaveBeenCalledWith(expect.any(String), 88.5);
        expect(playSound).toHaveBeenCalledWith('weigh-in');
    });

    it('names an invalid weight instead of saving', () => {
        jest.mocked(playSound).mockClear();
        const { getByText, getByLabelText, onSave } = renderDialog();
        fireEvent.changeText(getByLabelText('WeightField:weight'), 'abc');
        fireEvent.press(getByText('common:save'));
        expect(getByText('WeightInputModal:invalidWeight')).toBeTruthy();
        expect(onSave).not.toHaveBeenCalled();
        expect(playSound).not.toHaveBeenCalled();
    });

    it('saves a weight for another day, picked on the date wheels', () => {
        const { getByText, getByTestId, getByLabelText, onSave, onClose } = renderDialog();
        fireEvent.press(getByText('WeightInputModal:otherDate'));
        fireEvent.press(getByTestId('weight-date'));
        // The wheels open on yesterday, where "Other date" starts; confirming keeps it.
        fireEvent.press(getByTestId('date-picker-confirm'));
        fireEvent.changeText(getByLabelText('WeightField:weight'), '78.2');
        fireEvent.press(getByText('common:save'));
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        expect(onSave).toHaveBeenCalledWith(toLocalISODate(yesterday), 78.2);
        expect(onClose).toHaveBeenCalled();
    });

    it("takes today's weight that arrives while the dialog is open, unless something was typed", () => {
        const draw = (todayWeight: number | null) => (
            <ThemeProvider><WeightInputModal visible todayWeight={todayWeight} onSave={jest.fn()} onClose={jest.fn()} /></ThemeProvider>
        );
        const { getByLabelText, rerender } = render(draw(null));
        expect(getByLabelText('WeightField:weight').props.value).toBe('');
        rerender(draw(95.4));
        expect(getByLabelText('WeightField:weight').props.value).toBe('95.4');
        fireEvent.changeText(getByLabelText('WeightField:weight'), '96');
        rerender(draw(95.2));
        expect(getByLabelText('WeightField:weight').props.value).toBe('96');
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
        expect(getByLabelText('WeightField:weight').props.value).toBe('95.4');
        fireEvent.press(getByTestId('weight-more'));
        fireEvent.press(getByText('common:save'));
        expect(onSave).toHaveBeenCalledWith(expect.any(String), 95.5);
    });
});
