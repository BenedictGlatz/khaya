/**
 * @jest-environment jsdom
 */
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import HapticDrag from './HapticDrag.web';

// React's act() needs to know it runs in a test.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('HapticDrag (web)', () => {
    it('is a switch as big as the view around it, which still gets every touch', () => {
        const container = document.createElement('div');
        document.body.appendChild(container);
        const root = createRoot(container);
        const onTouchStart = jest.fn();
        const onTouchMove = jest.fn();
        act(() => root.render(createElement('div', { onTouchStart, onTouchMove }, createElement(HapticDrag))));
        const input = container.querySelector('input') as HTMLInputElement;
        expect(input.hasAttribute('switch')).toBe(true);
        expect(input.style.width).toBe('100%');
        expect(input.style.height).toBe('100%');

        act(() => {
            input.dispatchEvent(new Event('touchstart', { bubbles: true }));
            input.dispatchEvent(new Event('touchmove', { bubbles: true }));
        });
        expect(onTouchStart).toHaveBeenCalledTimes(1);
        expect(onTouchMove).toHaveBeenCalledTimes(1);

        act(() => root.unmount());
        container.remove();
    });
});
