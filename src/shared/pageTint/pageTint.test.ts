/**
 * @jest-environment jsdom
 */
import { setPageTint } from './pageTint';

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
});
