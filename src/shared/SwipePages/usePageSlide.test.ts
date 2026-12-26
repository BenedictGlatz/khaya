import { act, renderHook } from '@testing-library/react-native';
import type { LayoutChangeEvent } from 'react-native';
import { PAGE_SLIDE_DURATION_MS } from '@core/constants';
import { usePageSlide } from './usePageSlide';

const WIDTH = 400;
const layout = { nativeEvent: { layout: { x: 0, y: 0, width: WIDTH, height: 80 } } } as LayoutChangeEvent;

// The current number behind an Animated.Value.
const valueOf = (value: unknown): number => (value as { __getValue: () => number }).__getValue();

describe('usePageSlide', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    const setUp = () => {
        const onPrevious = jest.fn();
        const onNext = jest.fn();
        const { result, rerender } = renderHook(
            ({ pageKey }: { pageKey: string }) => usePageSlide(onPrevious, onNext, pageKey),
            { initialProps: { pageKey: '2026-12-14' } },
        );
        act(() => result.current.onLayout(layout));
        return { result, rerender, onPrevious, onNext };
    };

    it('measures the width of a page', () => {
        expect(setUp().result.current.width).toBe(WIDTH);
    });

    it('moves the pages with the finger', () => {
        const { result } = setUp();
        act(() => result.current.drag(-60));
        expect(valueOf(result.current.offsetX)).toBe(-60);
    });

    it('slides on until the next page fills the area, then turns to it', () => {
        const { result, onNext, onPrevious } = setUp();
        act(() => result.current.drag(-120));
        act(() => result.current.release(-120, -0.5));
        expect(onNext).not.toHaveBeenCalled();

        act(() => jest.advanceTimersByTime(PAGE_SLIDE_DURATION_MS * 3));
        expect(valueOf(result.current.offsetX)).toBe(-WIDTH);
        expect(onNext).toHaveBeenCalledTimes(1);
        expect(onPrevious).not.toHaveBeenCalled();
    });

    it('puts the row back in the middle once the new page is shown', () => {
        const { result, rerender } = setUp();
        act(() => result.current.release(-120, -0.5));
        act(() => jest.advanceTimersByTime(PAGE_SLIDE_DURATION_MS * 3));
        rerender({ pageKey: '2026-12-21' });
        expect(valueOf(result.current.offsetX)).toBe(0);
    });

    it('turns to the previous page on a swipe to the right', () => {
        const { result, onPrevious } = setUp();
        act(() => result.current.release(120, 0));
        act(() => jest.advanceTimersByTime(PAGE_SLIDE_DURATION_MS * 3));
        expect(valueOf(result.current.offsetX)).toBe(WIDTH);
        expect(onPrevious).toHaveBeenCalledTimes(1);
    });

    it('stays in place where there is no page', () => {
        const onPrevious = jest.fn();
        const { result } = renderHook(() => usePageSlide(onPrevious, undefined, 'last'));
        act(() => result.current.onLayout(layout));
        act(() => result.current.drag(-120));
        expect(valueOf(result.current.offsetX)).toBe(0);
        act(() => result.current.release(-120, -0.5));
        act(() => jest.advanceTimersByTime(PAGE_SLIDE_DURATION_MS * 10));
        expect(valueOf(result.current.offsetX)).toBeCloseTo(0);
        expect(onPrevious).not.toHaveBeenCalled();
    });

    it('springs back without turning on a short slow swipe', () => {
        const { result, onNext, onPrevious } = setUp();
        act(() => result.current.drag(-20));
        act(() => result.current.release(-20, -0.1));
        act(() => jest.advanceTimersByTime(PAGE_SLIDE_DURATION_MS * 10));
        expect(valueOf(result.current.offsetX)).toBeCloseTo(0);
        expect(onNext).not.toHaveBeenCalled();
        expect(onPrevious).not.toHaveBeenCalled();
    });
});
