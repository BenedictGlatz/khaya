import type { ReactElement } from 'react';

/** Props of {@link HapticPressOverlay}. */
export interface HapticPressOverlayProps {
    /** Whether the item it covers is chosen; the hidden switch shows the same. */
    checked: boolean;
    /** Whether a plain tap ticks too (while choosing); otherwise only the long press does. */
    tapTicks: boolean;
    /** A plain tap. */
    onPress: () => void;
    /** The finger rested on the item for {@link LONG_PRESS_MS}. */
    onLongPress: () => void;
    /** What a screen reader announces, already translated. */
    label: string;
    /** Handle for tests. */
    testID?: string;
}

/**
 * Native: nothing. On iOS and Android the row underneath handles tap and long
 * press itself and the tick comes from expo-haptics (`tapFeedback`). The web
 * version is HapticPressOverlay.web.tsx.
 * @param _props - Unused on native, see {@link HapticPressOverlayProps}
 * @returns Nothing
 */
export default function HapticPressOverlay(_props: HapticPressOverlayProps): ReactElement | null {
    return null;
}
