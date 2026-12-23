import { createElement } from 'react';
import type { ReactElement, SyntheticEvent } from 'react';
import type { HapticSwitchProps } from './HapticSwitch';

// Reaches a little past the button, like the hit slop of the button it covers.
const OVERHANG = -8;
// Nearly invisible; fully transparent controls are sometimes treated as not there.
const NEAR_INVISIBLE = 0.011;

/**
 * Web: an almost invisible native switch (`<input type="checkbox" switch>`)
 * laid over a tick button. On the iPhone, Safari plays a haptic tick when a
 * switch is toggled by a real tap, and only then: a click from code no longer
 * counts (WebKit bug 285120). So the user's finger has to land on a real
 * switch; this one takes the tap and passes it on as `onToggle`.
 *
 * The parent must be positioned (`position: 'relative'`, the default in React
 * Native) and the switch must come after the button, so it lies on top.
 * Touches stop here, so the button underneath does not toggle a second time.
 * @param props - Component props, see {@link HapticSwitchProps}
 * @returns The overlay
 */
export default function HapticSwitch({ checked, onToggle, label, testID = 'haptic-switch' }: HapticSwitchProps): ReactElement {
    const keepToSelf = (event: SyntheticEvent): void => event.stopPropagation();
    return createElement('input' as string, {
        type: 'checkbox',
        // An HTML attribute React does not know yet; an empty string sets it.
        switch: '',
        role: 'switch',
        checked,
        onChange: onToggle,
        onClick: keepToSelf,
        onPointerDown: keepToSelf,
        onMouseDown: keepToSelf,
        onTouchStart: keepToSelf,
        'aria-label': label,
        'data-testid': testID,
        style: {
            position: 'absolute',
            top: OVERHANG,
            right: OVERHANG,
            bottom: OVERHANG,
            left: OVERHANG,
            // An input is a replaced element: the four insets alone leave it at its own small
            // size in WebKit, so it is stretched over the parent explicitly.
            width: `calc(100% + ${-2 * OVERHANG}px)`,
            height: `calc(100% + ${-2 * OVERHANG}px)`,
            margin: 0,
            opacity: NEAR_INVISIBLE,
            cursor: 'pointer',
            zIndex: 1,
        },
    });
}
