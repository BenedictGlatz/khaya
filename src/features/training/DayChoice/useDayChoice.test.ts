import { act, renderHook } from '@testing-library/react-native';
import { useDayChoice } from './useDayChoice';

const view = { scrolled: 30, height: 600, footer: 130 };

describe('useDayChoice', () => {
    it('has one day open, moves to another, and closes when its page is turned away', () => {
        const { result, rerender } = renderHook(({ isInFront }: { isInFront: boolean }) => useDayChoice<'mon' | 'sun'>(isInFront), { initialProps: { isInFront: true } });
        act(() => { result.current.view.current = view; });
        act(() => result.current.openAt('mon', 10, 246));
        act(() => result.current.openAt('sun', 430, 246));
        expect(result.current.open).toEqual({ id: 'sun', offset: 200 });
        act(() => result.current.rename('mon'));
        expect(result.current.open).toEqual({ id: 'mon', offset: 200 });
        rerender({ isInFront: false });
        expect(result.current.open).toBeNull();
    });
});
