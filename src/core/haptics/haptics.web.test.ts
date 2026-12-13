/**
 * @jest-environment jsdom
 */
import { tapFeedback } from './haptics.web';

describe('tapFeedback (web)', () => {
    afterEach(() => {
        // jsdom has no navigator.vibrate of its own; remove the one a test added.
        delete (navigator as { vibrate?: unknown }).vibrate;
    });

    it('vibrates briefly where the browser can (Android)', () => {
        const vibrate = jest.fn(() => true);
        Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
        tapFeedback();
        expect(vibrate).toHaveBeenCalledWith(10);
    });

    it('does nothing where the browser cannot vibrate (Safari)', () => {
        expect(() => tapFeedback()).not.toThrow();
        expect(document.body.children).toHaveLength(0);
    });
});
