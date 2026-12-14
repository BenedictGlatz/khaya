import { createElement, useEffect, useRef } from 'react';
import type { MouseEvent, PointerEvent, ReactElement, SyntheticEvent } from 'react';
import { LONG_PRESS_MOVE_TOLERANCE, LONG_PRESS_MS } from '@core/constants';
import type { HapticPressOverlayProps } from './HapticPressOverlay';

// Nearly invisible; fully transparent controls are sometimes treated as not there.
const NEAR_INVISIBLE = 0.011;

/**
 * Web: an invisible `<label>` over a whole list row, holding a tiny native
 * switch (`<input type="checkbox" switch>`). On the iPhone, Safari plays a
 * haptic tick only when a real switch is toggled by a real tap (WebKit bug
 * 285120, see `@shared/HapticSwitch`); a tap on a label toggles its switch the
 * same way. The label, not the switch, covers the row because a switch follows
 * a dragging finger itself, which kept the list from scrolling; a label leaves
 * a swipe to the browser, so scrolling comes first and only a tap is a click.
 *
 * - A finger resting {@link LONG_PRESS_MS} without moving calls `onLongPress`;
 *   the switch then toggles on release, if the browser sends that click.
 * - A tap calls `onPress`. It ticks only when `tapTicks` is set (while
 *   choosing); otherwise the toggle is cancelled, which keeps it silent.
 * - A finger that moves (scrolling) does neither.
 *
 * The row underneath must be positioned (the React Native default) and this
 * must come after its content, so it lies on top. Touches stop here, so the
 * row does not react a second time.
 * @param props - Component props, see {@link HapticPressOverlayProps}
 * @returns The overlay
 */
export default function HapticPressOverlay({ checked, tapTicks, onPress, onLongPress, label, testID }: HapticPressOverlayProps): ReactElement {
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const start = useRef({ x: 0, y: 0 });
    // Whether the current touch already counted as a long press.
    const longPressed = useRef(false);

    const stopTimer = (): void => {
        if (timer.current !== null) clearTimeout(timer.current);
        timer.current = null;
    };
    useEffect(() => stopTimer, []);

    const keepToSelf = (event: SyntheticEvent): void => event.stopPropagation();

    const handlePointerDown = (event: PointerEvent): void => {
        event.stopPropagation();
        start.current = { x: event.clientX, y: event.clientY };
        longPressed.current = false;
        stopTimer();
        timer.current = setTimeout(() => {
            timer.current = null;
            longPressed.current = true;
            onLongPress();
        }, LONG_PRESS_MS);
    };

    // Moving the finger means scrolling: no long press.
    const handlePointerMove = (event: PointerEvent): void => {
        event.stopPropagation();
        const movedX = Math.abs(event.clientX - start.current.x);
        const movedY = Math.abs(event.clientY - start.current.y);
        if (movedX > LONG_PRESS_MOVE_TOLERANCE || movedY > LONG_PRESS_MOVE_TOLERANCE) stopTimer();
    };

    const handleClick = (event: MouseEvent): void => {
        event.stopPropagation();
        // The switch's own click, which the label's click sets off: the toggle itself.
        if (event.target instanceof HTMLInputElement) return;
        stopTimer();
        if (longPressed.current) {
            // The release after a long press: let the switch toggle, for the tick.
            longPressed.current = false;
            return;
        }
        // Cancelling the label's click keeps the switch, and so the tick, still.
        if (!tapTicks) event.preventDefault();
        onPress();
    };

    return createElement(
        'label',
        {
            onClick: handleClick,
            onPointerDown: handlePointerDown,
            onPointerMove: handlePointerMove,
            onPointerUp: stopTimer,
            onPointerCancel: stopTimer,
            onMouseDown: keepToSelf,
            onTouchStart: keepToSelf,
            // No menu or text selection under a resting finger.
            onContextMenu: (event: SyntheticEvent) => event.preventDefault(),
            'data-testid': testID,
            style: {
                position: 'absolute',
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
                margin: 0,
                cursor: 'pointer',
                zIndex: 1,
                userSelect: 'none',
                WebkitUserSelect: 'none',
                WebkitTouchCallout: 'none',
                WebkitTapHighlightColor: 'transparent',
            },
        },
        createElement('input' as string, {
            type: 'checkbox',
            // An HTML attribute React does not know yet; an empty string sets it.
            switch: '',
            role: 'switch',
            checked,
            // Controlled by `checked`; clicks are handled on the label.
            onChange: () => undefined,
            tabIndex: -1,
            'aria-label': label,
            // Tiny, so no finger lands on it and drags it; barely visible, since
            // Safari ignores controls below 1 % opacity.
            style: {
                position: 'absolute',
                top: 0,
                left: 0,
                width: 1,
                height: 1,
                margin: 0,
                opacity: NEAR_INVISIBLE,
            },
        }),
    );
}
