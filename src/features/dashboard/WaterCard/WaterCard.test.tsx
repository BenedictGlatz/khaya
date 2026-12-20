import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import WaterCard from './WaterCard';

const renderCard = (glasses: number, goal = 8) => {
    const handlers = { onAddGlass: jest.fn(), onRemoveGlass: jest.fn(), onChangeGoal: jest.fn() };
    const view = render(<ThemeProvider><WaterCard glasses={glasses} goal={goal} {...handlers} /></ThemeProvider>);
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
