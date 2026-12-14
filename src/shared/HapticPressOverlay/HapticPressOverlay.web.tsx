import { createElement, useEffect, useRef } from 'react';
import type { MouseEvent, PointerEvent, ReactElement, SyntheticEvent } from 'react';
import { LONG_PRESS_MOVE_TOLERANCE, LONG_PRESS_MS } from '@core/constants';
import type { HapticPressOverlayProps } from './HapticPressOverlay';

// Nearly invisible; fully transparent controls are sometimes treated as not there.
const NEAR_INVISIBLE = 0.011;

/**
 * Web: an almost invisible native switch (`<input type="checkbox" switch>`)
 * over a whole list row, which tells a tap from a long press itself. On the
 * iPhone, Safari plays a haptic tick only when a real switch is toggled by a
 * real tap (WebKit bug 285120, see `@shared/HapticSwitch`), so the finger must
 * land on one.
 *
 * - A finger resting {@link LONG_PRESS_MS} without moving calls `onLongPress`;
 *   the switch then toggles on release, which ticks.
 * - A tap calls `onPress`. It ticks only when `tapTicks` is set (while
 *   choosing); otherwise the switch's toggle is cancelled, which keeps it silent.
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
        stopTimer();
        if (longPressed.current) {
            // The release after a long press: let the switch toggle, for the tick.
            longPressed.current = false;
            return;
        }
        if (!tapTicks) event.preventDefault();
        onPress();
    };

    return createElement('input' as string, {
        type: 'checkbox',
        // An HTML attribute React does not know yet; an empty string sets it.
        switch: '',
        role: 'switch',
        checked,
        // Controlled by `checked`; clicks are handled in onClick.
        onChange: () => undefined,
        onClick: handleClick,
        onPointerDown: handlePointerDown,
        onPointerMove: handlePointerMove,
        onPointerUp: stopTimer,
        onPointerCancel: stopTimer,
        onMouseDown: keepToSelf,
        onTouchStart: keepToSelf,
        // No menu or text selection under a resting finger.
        onContextMenu: (event: SyntheticEvent) => event.preventDefault(),
        'aria-label': label,
        'data-testid': testID,
        style: {
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            width: '100%',
            height: '100%',
            margin: 0,
            opacity: NEAR_INVISIBLE,
            cursor: 'pointer',
            zIndex: 1,
            userSelect: 'none',
            WebkitUserSelect: 'none',
            WebkitTouchCallout: 'none',
            WebkitTapHighlightColor: 'transparent',
        },
    });
}
