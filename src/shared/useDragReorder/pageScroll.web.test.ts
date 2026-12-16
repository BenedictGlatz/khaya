/**
 * @jest-environment jsdom
 */
import { setPageScrollBlocked } from './pageScroll.web';

const fingerMove = (): Event => {
    const move = new Event('touchmove', { bubbles: true, cancelable: true });
    document.body.dispatchEvent(move);
    return move;
};

describe('setPageScrollBlocked (web)', () => {
    afterEach(() => setPageScrollBlocked(false));

    it('cancels finger moves while blocked, so the page cannot scroll, and lets them through again after', () => {
        expect(fingerMove().defaultPrevented).toBe(false);
        setPageScrollBlocked(true);
        expect(fingerMove().defaultPrevented).toBe(true);
        setPageScrollBlocked(false);
        expect(fingerMove().defaultPrevented).toBe(false);
    });

    it('can be blocked twice and still be allowed again with one call', () => {
        setPageScrollBlocked(true);
        setPageScrollBlocked(true);
        setPageScrollBlocked(false);
        expect(fingerMove().defaultPrevented).toBe(false);
    });
});
