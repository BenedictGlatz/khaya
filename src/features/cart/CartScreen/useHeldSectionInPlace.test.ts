import { act, renderHook } from '@testing-library/react-native';
import type { LayoutChangeEvent } from 'react-native';
import { useHeldSectionInPlace } from './useHeldSectionInPlace';

const layoutAt = (y: number): LayoutChangeEvent => ({ nativeEvent: { layout: { x: 0, y, width: 300, height: 40 } } } as LayoutChangeEvent);

describe('useHeldSectionInPlace', () => {
    it('keeps the list\'s height and puts room above the folded sections, so the held one stays put (#268)', () => {
        const { result, rerender } = renderHook(({ dragging }: { dragging: boolean }) => useHeldSectionInPlace(dragging), { initialProps: { dragging: false } });
        act(() => {
            result.current.onContentSizeChange(390, 621);
            result.current.rowLayout(0)(layoutAt(0));
            result.current.rowLayout(2)(layoutAt(190));
        });
        expect(result.current.minContentHeight).toBeUndefined();

        // Picked up: the list folds, and the third header moves up from 190 to 70.
        act(() => result.current.hold(2));
        rerender({ dragging: true });
        expect(result.current.minContentHeight).toBe(621);
        act(() => result.current.rowLayout(2)(layoutAt(70)));
        expect(result.current.spaceAbove).toBe(120);

        // Dropped: back to normal.
        rerender({ dragging: false });
        expect(result.current.spaceAbove).toBe(0);
        expect(result.current.minContentHeight).toBeUndefined();
    });

    it('leaves no room when the held header did not move', () => {
        const { result, rerender } = renderHook(({ dragging }: { dragging: boolean }) => useHeldSectionInPlace(dragging), { initialProps: { dragging: false } });
        act(() => result.current.rowLayout(0)(layoutAt(0)));
        act(() => result.current.hold(0));
        rerender({ dragging: true });
        act(() => result.current.rowLayout(0)(layoutAt(0)));
        expect(result.current.spaceAbove).toBe(0);
    });
});
