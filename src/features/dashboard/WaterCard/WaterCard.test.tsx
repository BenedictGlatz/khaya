import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { tapFeedback } from '@core/haptics';
import WaterCard from './WaterCard';

jest.mock('@core/haptics', () => ({ tapFeedback: jest.fn() }));

const renderCard = (glasses: number, goal = 8, saunaExtra = 0) => {
    const handlers = { onAddGlass: jest.fn(), onRemoveGlass: jest.fn(), onChangeGoal: jest.fn(), onFillUp: jest.fn(), onEmpty: jest.fn() };
    const view = render(<ThemeProvider><WaterCard glasses={glasses} goal={goal} saunaExtra={saunaExtra} {...handlers} /></ThemeProvider>);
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

    it('says how much of the goal is for the sauna (#433)', () => {
        const without = renderCard(3);
        expect(without.queryByTestId('water-sauna')).toBeNull();
        without.unmount();
        expect(renderCard(3, 10, 2).getByTestId('water-sauna')).toBeTruthy();
    });

    it('says how much to drink and why more, with a tick to take away while it is passive (#527, #565)', () => {
        const noop = jest.fn();
        const assumption = { holds: true, toggle: jest.fn() };
        const card = (activityExtra: number, saunaExtra: number) => (
            <ThemeProvider>
                <WaterCard
                    assumption={assumption} glasses={3} goal={10} activityExtra={activityExtra} saunaExtra={saunaExtra}
                    onAddGlass={noop} onRemoveGlass={noop} onFillUp={noop} onEmpty={noop} onChangeGoal={noop}
                />
            </ThemeProvider>
        );
        const { getByTestId, getByText, queryByTestId, rerender } = render(card(2, 2));
        expect(getByText('WaterCard:toDrink')).toBeTruthy();
        expect(getByTestId('water-activity')).toBeTruthy();
        expect(getByTestId('water-sauna')).toBeTruthy();
        for (const id of ['water-drop', 'water-add', 'water-remove', 'water-note']) expect(queryByTestId(id)).toBeNull();
        expect(getByTestId('water-assumed')).toHaveTextContent('common:byItself');
        fireEvent.press(getByTestId('water-tick'));
        expect(assumption.toggle).toHaveBeenCalledTimes(1);
        assumption.holds = false;
        rerender(card(0, 0));
        expect(getByTestId('water-assumed')).toHaveTextContent('common:notToday');
        expect(queryByTestId('water-activity')).toBeNull();
        expect(queryByTestId('water-sauna')).toBeNull();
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
