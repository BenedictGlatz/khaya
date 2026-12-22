import React, { useEffect as mockUseEffect } from 'react';
import { AccessibilityInfo } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Path } from 'react-native-svg';
import { tapFeedback } from '@core/haptics';
import ProfileChameleon from './ProfileChameleon';

// As the real one: runs again when its callback changes, here once less motion is asked for.
jest.mock('@react-navigation/native', () => ({
    useFocusEffect: (effect: () => undefined | (() => void)) => mockUseEffect(effect, [effect]),
}));
jest.mock('@core/haptics', () => ({ tapFeedback: jest.fn() }));

const pass = (milliseconds: number): void => { act(() => { jest.advanceTimersByTime(milliseconds); }); };
// Lets the question for less motion be answered.
const answer = async (): Promise<void> => { await act(async () => { await jest.advanceTimersByTimeAsync(0); }); };
// The shut eyes. Asked by the drawing's own props, as the svg mock replaces the test ids.
const renderChameleon = () => {
    const screen = render(<ProfileChameleon size={84} width={55} color="#B5E550" />);
    const lids = () => screen.UNSAFE_getAllByType(Path).filter(path => path.props.testID === 'profile-chameleon-lid');
    return { ...screen, lids };
};

describe('ProfileChameleon', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.mocked(tapFeedback).mockClear();
    });
    afterEach(() => {
        jest.restoreAllMocks();
        jest.useRealTimers();
    });

    it('squeezes its eyes shut while pressed, with a tick, and opens them again', async () => {
        const { getByTestId, lids } = renderChameleon();
        await answer();
        const figure = getByTestId('profile-chameleon', { includeHiddenElements: true });
        fireEvent(figure, 'pressIn', { nativeEvent: { locationX: 10 } });
        pass(200);
        expect(lids()).toHaveLength(2);
        expect(tapFeedback).toHaveBeenCalledTimes(1);
        fireEvent(figure, 'pressOut');
        pass(600);
        expect(lids()).toHaveLength(0);
    });

    it('blinks by itself after a while', async () => {
        const { lids } = renderChameleon();
        await answer();
        let blinked = false;
        for (let passed = 0; passed < 6000 && !blinked; passed += 50) {
            pass(50);
            blinked = lids().length === 2;
        }
        expect(blinked).toBe(true);
    });

    it('leaves no timer running once it is gone', async () => {
        const { unmount } = renderChameleon();
        await answer();
        pass(500);
        unmount();
        expect(jest.getTimerCount()).toBe(0);
    });

    it('keeps still with less motion asked for, and only shuts its eyes under the finger', async () => {
        jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
        const { getByTestId, lids } = renderChameleon();
        await answer();
        expect(jest.getTimerCount()).toBe(0);
        const figure = getByTestId('profile-chameleon', { includeHiddenElements: true });
        fireEvent(figure, 'pressIn', { nativeEvent: { locationX: 10 } });
        expect(lids()).toHaveLength(2);
        fireEvent(figure, 'pressOut');
        expect(lids()).toHaveLength(0);
        expect(jest.getTimerCount()).toBe(0);
    });
});
