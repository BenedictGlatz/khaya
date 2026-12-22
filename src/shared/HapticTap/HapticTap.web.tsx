import { createElement } from 'react';
import type { ReactElement, SyntheticEvent } from 'react';

// Nearly invisible: Safari ignores controls below 1 % opacity.
const NEAR_INVISIBLE = 0.011;

/**
 * Web: makes the iPhone tick when the pressable around it is tapped. Safari has no vibration; it
 * plays a haptic tick only when a real tap toggles a native switch (`@shared/HapticSwitch`), which
 * happens as the finger lifts. So an invisible `<label>` fills the pressable and toggles a tiny
 * switch whose state means nothing. Touches go on to the pressable, which reacts as without it, and
 * a finger that starts to scroll there scrolls.
 *
 * It goes inside the pressable, as its last child. Pure decoration: a screen reader and the
 * keyboard pass over it.
 * @returns The overlay
 */
export default function HapticTap(): ReactElement {
    return createElement(
        'label',
        {
            'aria-hidden': true,
            'data-testid': 'haptic-tap',
            // No menu under a resting finger.
            onContextMenu: (event: SyntheticEvent) => event.preventDefault(),
            style: {
                position: 'absolute',
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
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
            tabIndex: -1,
            // The label's click clicks the switch too; let through, it would press the button a second time.
            onClick: (event: SyntheticEvent) => event.stopPropagation(),
            // Tiny, so no finger lands on it and drags it.
            style: { position: 'absolute', top: 0, left: 0, width: 1, height: 1, margin: 0, opacity: NEAR_INVISIBLE },
        }),
    );
}
