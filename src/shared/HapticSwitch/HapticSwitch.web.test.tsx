/**
 * @jest-environment jsdom
 */
import { createElement } from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import HapticSwitch from './HapticSwitch.web';

// React's act() needs to know it runs in a test.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('HapticSwitch (web)', () => {
    it('is a real switch that passes a tap on and keeps it from the button below', () => {
        const container = document.createElement('div');
        document.body.appendChild(container);
        const onToggle = jest.fn();
        // React Native Web's buttons listen through React's own events.
        const buttonBelow = jest.fn();

        const root = createRoot(container);
        act(() => {
            root.render(createElement(
                'div',
                { onClick: buttonBelow, onPointerDown: buttonBelow },
                createElement(HapticSwitch, { checked: false, onToggle, label: 'Eaten' }),
            ));
        });
        const input = container.querySelector('input');
        expect(input?.type).toBe('checkbox');
        expect(input?.hasAttribute('switch')).toBe(true);

        act(() => {
            input?.click();
        });
        expect(onToggle).toHaveBeenCalledTimes(1);
        expect(buttonBelow).not.toHaveBeenCalled();

        act(() => root.unmount());
        container.remove();
    });
});
