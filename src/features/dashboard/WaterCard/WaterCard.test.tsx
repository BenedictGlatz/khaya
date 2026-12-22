import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { tapFeedback } from '@core/haptics';
import WaterCard from './WaterCard';

jest.mock('@core/haptics', () => ({ tapFeedback: jest.fn() }));

const renderCard = (glasses: number, goal = 8, saunaDay: boolean | null = null) => {
    const handlers = { onAddGlass: jest.fn(), onRemoveGlass: jest.fn(), onChangeGoal: jest.fn(), onFillUp: jest.fn(), onEmpty: jest.fn(), onToggleSaunaDay: jest.fn() };
    const view = render(<ThemeProvider><WaterCard glasses={glasses} goal={goal} saunaDay={saunaDay} {...handlers} /></ThemeProvider>);
    return { ...view, ...handlers };
};

describe('WaterCard', () => {
    it('counts the glasses towards the goal and adds one from the button and the drop', () => {
        const { getByTestId, onAddGlass } = renderCard(3);
        expect(getByTestId('water-note').props.children).toBe('WaterCard:progress');
        fireEvent.press(getByTestId('water-add'));
        fireEvent.press(getByTestId('water-drop'));
        expect(onAddGlass).toHaveBeenCalledTimes(2);
    });

    it('fills up on a long press of the drop or the button (#368)', () => {
        const { getByTestId, onFillUp, onAddGlass } = renderCard(3);
        fireEvent(getByTestId('water-drop'), 'longPress');
        fireEvent(getByTestId('water-add'), 'longPress');
        expect(onFillUp).toHaveBeenCalledTimes(2);
        expect(onAddGlass).not.toHaveBeenCalled();
    });

    it('empties on a long press of the minus, and every press can be felt', () => {
        jest.mocked(tapFeedback).mockClear();
        const { getByTestId, onEmpty, onRemoveGlass } = renderCard(3);
        fireEvent(getByTestId('water-remove'), 'longPress');
        expect(onEmpty).toHaveBeenCalledTimes(1);
        expect(onRemoveGlass).not.toHaveBeenCalled();
        for (const button of ['water-drop', 'water-add', 'water-remove']) fireEvent.press(getByTestId(button));
        expect(tapFeedback).toHaveBeenCalledTimes(4);
    });

    it('offers a sauna day only when switched on in the settings (#368)', () => {
        const without = renderCard(3);
        expect(without.queryByTestId('water-sauna')).toBeNull();
        without.unmount();
        const { getByTestId, onToggleSaunaDay } = renderCard(3, 12, true);
        expect(getByTestId('water-sauna').props.accessibilityState).toEqual(expect.objectContaining({ checked: true }));
        fireEvent.press(getByTestId('water-sauna'));
        expect(onToggleSaunaDay).toHaveBeenCalled();
    });

    it('takes a glass back, but not below none', () => {
        const some = renderCard(2);
        fireEvent.press(some.getByTestId('water-remove'));
        expect(some.onRemoveGlass).toHaveBeenCalled();
        some.unmount();

        const none = renderCard(0);
        expect(none.getByTestId('water-remove').props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }));
    });

    it('cheers once the goal is reached, and opens the goal', () => {
        const { getByTestId, onChangeGoal } = renderCard(8);
        expect(getByTestId('water-note').props.children).toBe('WaterCard:reached');
        fireEvent.press(getByTestId('water-change-goal'));
        expect(onChangeGoal).toHaveBeenCalled();
    });
});
