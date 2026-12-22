/**
 * @jest-environment jsdom
 */
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import HapticTap from './HapticTap.web';

// React's act() needs to know it runs in a test.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('HapticTap (web)', () => {
    it('toggles its switch on every tap and lets the press through to what is around it', () => {
        const container = document.createElement('div');
        document.body.appendChild(container);
        const root = createRoot(container);
        const onMouseDown = jest.fn();
        const onClick = jest.fn();
        act(() => root.render(createElement('div', { onMouseDown, onClick }, createElement(HapticTap))));
        const label = container.querySelector('label') as HTMLLabelElement;
        const input = container.querySelector('input') as HTMLInputElement;
        expect(input.hasAttribute('switch')).toBe(true);

        act(() => {
            label.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
            label.click();
        });
        expect(onMouseDown).toHaveBeenCalledTimes(1);
        // The switch's own click stays inside: one tap is one press.
        expect(onClick).toHaveBeenCalledTimes(1);
        expect(input.checked).toBe(true);
        act(() => label.click());
        expect(input.checked).toBe(false);

        act(() => root.unmount());
        container.remove();
    });
});
