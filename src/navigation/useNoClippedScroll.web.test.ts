/**
 * @jest-environment jsdom
 */
import { renderHook } from '@testing-library/react-native';
import useNoClippedScroll, { isClippedView } from './useNoClippedScroll.web';

const element = (overflow: string): HTMLDivElement => {
    const div = document.createElement('div');
    div.style.overflow = overflow;
    document.body.appendChild(div);
    return div;
};

const scroll = (target: HTMLElement, left: number, top: number): void => {
    target.scrollLeft = left;
    target.scrollTop = top;
    target.dispatchEvent(new Event('scroll'));
};

describe('useNoClippedScroll (web)', () => {
    it('undoes a scroll of a clipped view, and leaves scroll views alone', () => {
        const { unmount } = renderHook(() => useNoClippedScroll());
        const clipped = element('hidden');
        const scrolling = element('auto');

        scroll(clipped, 314, 20);
        scroll(scrolling, 314, 20);
        expect(clipped.scrollLeft).toBe(0);
        expect(clipped.scrollTop).toBe(0);
        expect(scrolling.scrollLeft).toBe(314);

        // Unmounted, it stops listening.
        unmount();
        scroll(clipped, 50, 0);
        expect(clipped.scrollLeft).toBe(50);
    });

    it('knows a clipped view by its overflow', () => {
        expect(isClippedView(element('hidden'))).toBe(true);
        expect(isClippedView(element('visible'))).toBe(false);
        expect(isClippedView(null)).toBe(false);
    });
});
