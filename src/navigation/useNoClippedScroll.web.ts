import { useEffect } from 'react';

/**
 * Whether a scrolled element is a clipped view that must not move: React
 * Native's `overflow: 'hidden'` becomes CSS `overflow: hidden`, which hides
 * what sticks out but still lets the browser scroll the content.
 * @param target - What the scroll event came from
 * @returns True for an element with hidden overflow
 */
export const isClippedView = (target: EventTarget | null): target is HTMLElement =>
    target instanceof HTMLElement && getComputedStyle(target).overflow === 'hidden';

/**
 * Keeps every clipped view where React Native put it. Chrome scrolls a view
 * with hidden overflow to show an element that gets the focus, and works the
 * position out without the pager's sideways shift: a tap on the + of the
 * ingredients moved the whole tab pager by 314 px, and it stayed there
 * (#192). React Native never scrolls such a view itself, so any scroll of one
 * is undone at once.
 */
const useNoClippedScroll = (): void => {
    useEffect(() => {
        const undoScroll = (event: Event): void => {
            const target = event.target;
            if (!isClippedView(target)) return;
            if (target.scrollLeft !== 0) target.scrollLeft = 0;
            if (target.scrollTop !== 0) target.scrollTop = 0;
        };
        // Scroll events do not bubble, so listen while they travel down.
        document.addEventListener('scroll', undoScroll, true);
        return () => document.removeEventListener('scroll', undoScroll, true);
    }, []);
};

export default useNoClippedScroll;
