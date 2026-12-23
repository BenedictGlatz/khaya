import type { ReactElement } from 'react';

/** Props of {@link HapticSwitch}. */
export interface HapticSwitchProps {
    /** Whether the thing it covers is ticked. */
    checked: boolean;
    /** Called when the user taps it. */
    onToggle: () => void;
    /** What a screen reader announces, already translated. */
    label: string;
    /** Handle for tests; `haptic-switch` unless given. */
    testID?: string;
}

/**
 * Native: nothing. iOS and Android get their haptic tap from expo-haptics
 * (`tapFeedback`), and the button underneath handles the tap itself. The web
 * version is HapticSwitch.web.tsx.
 * @param _props - Unused on native, see {@link HapticSwitchProps}
 * @returns Nothing
 */
export default function HapticSwitch(_props: HapticSwitchProps): ReactElement | null {
    return null;
}
