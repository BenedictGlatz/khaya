/**
 * @jest-environment jsdom
 */
import { createElement } from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { LONG_PRESS_MS } from '@core/constants';
import HapticPressOverlay from './HapticPressOverlay.web';
import type { HapticPressOverlayProps } from './HapticPressOverlay';

// React's act() needs to know it runs in a test.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// jsdom has no PointerEvent; a MouseEvent with the pointer event's name carries clientX/Y the same way.
const pointer = (target: Element, type: string, x = 10, y = 10): void => {
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y }));
};

// Whether the last click was left to toggle the switch. Read on React's root
// node by a listener added after React's own, so it runs once those have.
let lastClickToggled = false;
const recordClick = (event: Event): void => { lastClickToggled = !event.defaultPrevented; };

describe('HapticPressOverlay (web)', () => {

    let container: HTMLDivElement;
    let root: Root;
    const rowBelow = jest.fn();

    const mount = (props: Partial<HapticPressOverlayProps>): { input: HTMLInputElement; onPress: jest.Mock; onLongPress: jest.Mock } => {
        const onPress = jest.fn();
        const onLongPress = jest.fn();
        act(() => {
            root.render(createElement(
                'div',
                { onClick: rowBelow, onPointerDown: rowBelow },
                createElement(HapticPressOverlay, { checked: false, tapTicks: false, onPress, onLongPress, label: 'Oats', ...props }),
            ));
        });
        container.addEventListener('click', recordClick);
        lastClickToggled = false;
        const input = container.querySelector('input');
        if (!input) throw new Error('no switch rendered');
        return { input, onPress, onLongPress };
    };

    beforeEach(() => {
        jest.useFakeTimers();
        rowBelow.mockClear();
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        jest.useRealTimers();
    });

    it('is a real switch, and a tap opens the item without toggling it', () => {
        const { input, onPress, onLongPress } = mount({});
        expect(input.type).toBe('checkbox');
        expect(input.hasAttribute('switch')).toBe(true);

        act(() => {
            pointer(input, 'pointerdown');
            pointer(input, 'pointerup');
            input.click();
        });
        expect(onPress).toHaveBeenCalledTimes(1);
        expect(onLongPress).not.toHaveBeenCalled();
        // Cancelled, so Safari plays no tick for a plain open.
        expect(lastClickToggled).toBe(false);
        expect(rowBelow).not.toHaveBeenCalled();
    });

    it('calls onLongPress after a resting finger, and lets the release toggle the switch', () => {
        const { input, onPress, onLongPress } = mount({});
        act(() => {
            pointer(input, 'pointerdown');
            jest.advanceTimersByTime(LONG_PRESS_MS);
        });
        expect(onLongPress).toHaveBeenCalledTimes(1);

        act(() => {
            pointer(input, 'pointerup');
            input.click();
        });
        expect(lastClickToggled).toBe(true);
        expect(onPress).not.toHaveBeenCalled();
    });

    it('ignores a finger that moves away, as when scrolling', () => {
        const { input, onLongPress } = mount({});
        act(() => {
            pointer(input, 'pointerdown', 10, 10);
            pointer(input, 'pointermove', 10, 60);
            jest.advanceTimersByTime(LONG_PRESS_MS * 2);
        });
        expect(onLongPress).not.toHaveBeenCalled();
    });

    it('lets a tap toggle the switch while choosing, for the tick', () => {
        const { input, onPress } = mount({ tapTicks: true });
        act(() => {
            input.click();
        });
        expect(onPress).toHaveBeenCalledTimes(1);
        expect(lastClickToggled).toBe(true);
    });
});
