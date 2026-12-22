import { act, renderHook } from '@testing-library/react-native';
import type { Animated } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { closesOnRelease, isSwipeDownFromTop, useSwipeDownToClose } from './useSwipeDownToClose';

// A finger that came down at startY and has moved since, as the PanResponder reports it before the sheet has taken it.
const move = (startY: number, dy: number, dx = 0, vy = 0) => ({ moveY: startY + dy, dx, dy, vy });

describe('isSwipeDownFromTop', () => {
    it('takes a downward move that starts on the sheet\'s top band', () => {
        expect(isSwipeDownFromTop(move(320, 20), 300, 96)).toBe(true);
    });

    it('leaves a move that starts lower down, goes up, sideways or barely moves', () => {
        expect(isSwipeDownFromTop(move(420, 20), 300, 96)).toBe(false);
        expect(isSwipeDownFromTop(move(320, -20), 300, 96)).toBe(false);
        expect(isSwipeDownFromTop(move(320, 20, 40), 300, 96)).toBe(false);
        expect(isSwipeDownFromTop(move(320, 4), 300, 96)).toBe(false);
    });
});

describe('closesOnRelease', () => {
    it('closes when pulled far enough or flicked down, and springs back otherwise', () => {
        expect(closesOnRelease(move(0, 200))).toBe(true);
        expect(closesOnRelease(move(0, 40, 0, 1.2))).toBe(true);
        expect(closesOnRelease(move(0, 40, 0, 0.1))).toBe(false);
        expect(closesOnRelease(move(0, -40, 0, 1.2))).toBe(false);
    });
});

describe('useSwipeDownToClose', () => {
    it('starts in place each time the sheet opens', () => {
        const { result, rerender } = renderHook(
            ({ visible }: { visible: boolean }) => useSwipeDownToClose(jest.fn(), { visible }),
            { initialProps: { visible: true } },
        );
        const offset = result.current.style.transform[0]?.translateY as Animated.Value;
        act(() => {
            result.current.onLayout({ nativeEvent: { layout: { x: 0, y: 300, width: 390, height: 400 } } } as LayoutChangeEvent);
            offset.setValue(400);
        });
        rerender({ visible: false });
        rerender({ visible: true });
        expect((offset as unknown as { __getValue: () => number }).__getValue()).toBe(0);
    });
});
