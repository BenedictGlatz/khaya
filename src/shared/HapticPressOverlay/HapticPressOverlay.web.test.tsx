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
    // A click below must not come (the row would act twice); touches must (the pager follows them).
    const rowBelow = jest.fn();
    const pageBelow = jest.fn();

    const mount = (props: Partial<HapticPressOverlayProps>): {
        input: HTMLInputElement; label: HTMLLabelElement; onPress: jest.Mock; onLongPress: jest.Mock; toggles: () => number;
    } => {
        const onPress = jest.fn();
        const onLongPress = jest.fn();
        act(() => {
            root.render(createElement(
                'div',
                { onClick: rowBelow, onPointerDown: pageBelow, onTouchStart: pageBelow, onMouseDown: pageBelow },
                createElement(HapticPressOverlay, { checked: false, tapTicks: false, onPress, onLongPress, label: 'Oats', ...props }),
            ));
        });
        container.addEventListener('click', recordClick);
        lastClickToggled = false;
        const input = container.querySelector('input');
        const label = container.querySelector('label');
        if (!input || !label) throw new Error('no label with a switch rendered');
        // Each click that reaches the switch is a toggle: what makes the iPhone tick.
        let toggleCount = 0;
        input.addEventListener('click', () => { toggleCount += 1; });
        return { input, label, onPress, onLongPress, toggles: () => toggleCount };
    };

    beforeEach(() => {
        jest.useFakeTimers();
        rowBelow.mockClear();
        pageBelow.mockClear();
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        jest.useRealTimers();
    });

    it('covers the row with a label holding a tiny real switch', () => {
        const { input, label } = mount({});
        expect(input.type).toBe('checkbox');
        expect(input.hasAttribute('switch')).toBe(true);
        expect(label.contains(input)).toBe(true);
        expect(label.style.position).toBe('absolute');
        expect(input.style.width).toBe('1px');
    });

    it('opens the item on a tap without toggling the switch', () => {
        const { label, onPress, onLongPress, toggles } = mount({});
        act(() => {
            pointer(label, 'pointerdown');
            pointer(label, 'pointerup');
            label.click();
        });
        expect(onPress).toHaveBeenCalledTimes(1);
        expect(onLongPress).not.toHaveBeenCalled();
        // Cancelled, so Safari plays no tick for a plain open.
        expect(toggles()).toBe(0);
        expect(lastClickToggled).toBe(false);
        expect(rowBelow).not.toHaveBeenCalled();
    });

    it('calls onLongPress after a resting finger, and lets the release toggle the switch', () => {
        const { label, onPress, onLongPress, toggles } = mount({});
        act(() => {
            pointer(label, 'pointerdown');
            jest.advanceTimersByTime(LONG_PRESS_MS);
        });
        expect(onLongPress).toHaveBeenCalledTimes(1);

        act(() => {
            pointer(label, 'pointerup');
            label.click();
        });
        expect(toggles()).toBe(1);
        expect(onPress).not.toHaveBeenCalled();
    });

    it('lets touches through to the page, so the list scrolls and the tab pager follows a swipe', () => {
        const { label } = mount({});
        act(() => {
            pointer(label, 'pointerdown');
            label.dispatchEvent(new Event('touchstart', { bubbles: true }));
            pointer(label, 'mousedown');
        });
        expect(pageBelow).toHaveBeenCalledTimes(3);
    });

    it('ignores a finger that moves away, as when scrolling', () => {
        const { label, onLongPress } = mount({});
        act(() => {
            pointer(label, 'pointerdown', 10, 10);
            pointer(label, 'pointermove', 10, 60);
            jest.advanceTimersByTime(LONG_PRESS_MS * 2);
        });
        expect(onLongPress).not.toHaveBeenCalled();
    });

    it('lets a tap toggle the switch while choosing, for the tick, and acts once', () => {
        const { label, onPress, toggles } = mount({ tapTicks: true });
        act(() => {
            label.click();
        });
        expect(onPress).toHaveBeenCalledTimes(1);
        expect(toggles()).toBe(1);
        expect(rowBelow).not.toHaveBeenCalled();
    });
});
