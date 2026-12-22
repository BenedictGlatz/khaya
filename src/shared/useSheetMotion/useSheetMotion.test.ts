import { act, renderHook } from '@testing-library/react-native';
import type { LayoutChangeEvent } from 'react-native';
import { closesOnRelease, isSwipeDownFromTop, useSheetMotion } from './useSheetMotion';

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

describe('useSheetMotion', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    const valueOf = (value: unknown): number => (value as { __getValue: () => number }).__getValue();
    const layout = { nativeEvent: { layout: { x: 0, y: 300, width: 390, height: 400 } } } as LayoutChangeEvent;
    const renderSheet = (visible: boolean) => renderHook(
        (props: { visible: boolean }) => useSheetMotion(jest.fn(), props),
        { initialProps: { visible } },
    );

    it('slides the sheet in from below while the page behind fades dark in place', () => {
        const { result } = renderSheet(true);
        const offset = (): number => valueOf(result.current.style.transform[0]?.translateY);
        expect(valueOf(result.current.backdropStyle.opacity)).toBe(0);
        act(() => result.current.onLayout(layout));
        expect(offset()).toBe(400);
        act(() => { jest.advanceTimersByTime(1000); });
        expect(offset()).toBe(0);
        expect(valueOf(result.current.backdropStyle.opacity)).toBe(1);
    });

    it('stays mounted until the sheet has slid out, and can open again', () => {
        const { result, rerender } = renderSheet(true);
        act(() => result.current.onLayout(layout));
        act(() => { jest.advanceTimersByTime(1000); });
        rerender({ visible: false });
        expect(result.current.mounted).toBe(true);
        act(() => { jest.advanceTimersByTime(1000); });
        expect(result.current.mounted).toBe(false);

        rerender({ visible: true });
        expect(result.current.mounted).toBe(true);
        act(() => result.current.onLayout(layout));
        act(() => { jest.advanceTimersByTime(1000); });
        expect(valueOf(result.current.style.transform[0]?.translateY)).toBe(0);
    });
});
