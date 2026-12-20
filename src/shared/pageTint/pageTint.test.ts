/**
 * @jest-environment jsdom
 */
import { setPageTint } from './pageTint';

describe('setPageTint', () => {
    it('colours the page and its theme-color, and gives both back', () => {
        setPageTint('#B5E550');
        expect(document.body.style.backgroundColor).not.toBe('');
        expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#B5E550');

        setPageTint(null);
        expect(document.body.style.backgroundColor).toBe('');
        expect(document.documentElement.style.backgroundColor).toBe('');
        expect(document.querySelector('meta[name="theme-color"]')).toBeNull();
    });
});
