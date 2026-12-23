import { createElement } from 'react';
import type { ReactElement, SyntheticEvent } from 'react';

// Nearly invisible: Safari ignores controls below 1 % opacity.
const NEAR_INVISIBLE = 0.011;

/**
 * Web: makes the iPhone tick when something is dragged, not only when it is tapped. `HapticTap` ticks
 * through a label, which a dragging finger never clicks. Here the native switch itself fills the view:
 * Safari lets a switch follow the finger, and ticks as it is pulled across the middle or let go.
 *
 * It goes inside the view that follows the finger, as its last child; every touch goes on to that view.
 * A switch keeps the page from scrolling under the finger, so never put it over a list. Pure
 * decoration: a screen reader and the keyboard pass over it.
 * @returns The overlay
 */
export default function HapticDrag(): ReactElement {
    return createElement('input' as string, {
        type: 'checkbox',
        // An HTML attribute React does not know yet; an empty string sets it.
        switch: '',
        tabIndex: -1,
        'aria-hidden': true,
        'data-testid': 'haptic-drag',
        // No menu under a resting finger.
        onContextMenu: (event: SyntheticEvent) => event.preventDefault(),
        style: {
            position: 'absolute',
            top: 0,
            left: 0,
            // A switch keeps its own small size unless it is told another.
            width: '100%',
            height: '100%',
            margin: 0,
            opacity: NEAR_INVISIBLE,
            touchAction: 'none',
            WebkitTouchCallout: 'none',
            WebkitTapHighlightColor: 'transparent',
        },
    });
}
