import { act, renderHook } from '@testing-library/react-native';
import { useDragReorder } from './useDragReorder';

describe('useDragReorder', () => {
    it('shows the list in its own order until a row is picked up, and nothing moves on a cancel', () => {
        const onMove = jest.fn();
        const { result } = renderHook(() => useDragReorder(3, onMove));
        expect(result.current.order).toEqual([0, 1, 2]);
        expect(result.current.draggedIndex).toBeNull();

        act(() => result.current.start(1));
        expect(result.current.draggedIndex).toBe(1);
        expect(result.current.order).toEqual([0, 1, 2]);

        act(() => result.current.cancel());
        expect(result.current.draggedIndex).toBeNull();
        expect(onMove).not.toHaveBeenCalled();
    });
});
