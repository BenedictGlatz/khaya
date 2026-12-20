/**
 * @jest-environment jsdom
 */
import type { Animated } from 'react-native';
import { setPageTint, setShownShares, shownShareValue } from './pageTint';

describe('setPageTint', () => {
    it('colours the page and its theme-color, and gives both back', () => {
        setPageTint('#B5E550');
        expect(document.body.style.backgroundColor).not.toBe('');
        expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#B5E550');
        // A strip fixed at the top that iOS reads the colour from, replaced on every change.
        const first = document.querySelector<HTMLElement>('[data-status-bar-tint]');
        expect(first?.style.position).toBe('fixed');
        expect(first?.style.pointerEvents).toBe('none');
        setPageTint('#4FDF8F');
        const strips = document.querySelectorAll('[data-status-bar-tint]');
        expect(strips).toHaveLength(1);
        expect(strips[0]).not.toBe(first);

        setPageTint(null);
        expect(document.querySelector('[data-status-bar-tint]')).toBeNull();
        expect(document.body.style.backgroundColor).toBe('');
        expect(document.documentElement.style.backgroundColor).toBe('');
        expect(document.querySelector('meta[name="theme-color"]')).toBeNull();
    });

    it('leaves the page alone when the colour is the one already there, as on most frames of a swipe (#347)', () => {
        setPageTint('#B5E550');
        const strip = document.querySelector('[data-status-bar-tint]');
        setPageTint('#B5E550');
        expect(document.querySelector('[data-status-bar-tint]')).toBe(strip);
        setPageTint(null);
    });
});

// The value an animated value holds now (its getter is internal to React Native).
const valueOf = (value: Animated.Value): number => (value as unknown as { __getValue: () => number }).__getValue();

describe('shownShareValue', () => {
    it('follows the shares the tab bar sets, as one value per route (#347)', () => {
        const cart = shownShareValue('Cart');
        expect(shownShareValue('Cart')).toBe(cart);
        expect(valueOf(cart)).toBe(1);
        setShownShares(new Map([['Diet', 0.75], ['Cart', 0.25]]));
        expect(valueOf(cart)).toBe(0.25);
        setShownShares(new Map([['Diet', 1]]));
        expect(valueOf(cart)).toBe(0);
        setShownShares(new Map());
        expect(valueOf(cart)).toBe(1);
    });
});
