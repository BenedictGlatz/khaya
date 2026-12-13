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

    it('toggles a hidden switch where it cannot (Safari), and leaves nothing behind', () => {
        const clicks: string[] = [];
        document.addEventListener('click', event => {
            const target = event.target as HTMLElement;
            clicks.push(target.tagName);
            const toggle = target.querySelector('input');
            if (toggle) clicks.push(`switch=${toggle.hasAttribute('switch')}`);
        });

        tapFeedback();

        expect(clicks).toContain('LABEL');
        expect(clicks).toContain('switch=true');
        expect(document.body.children).toHaveLength(0);
    });
});
