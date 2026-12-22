import type { ReactElement } from 'react';

/**
 * Native: nothing. On iOS and Android the tick comes from expo-haptics
 * (`tapFeedback`). The web version is HapticTap.web.tsx.
 * @returns Nothing
 */
export default function HapticTap(): ReactElement | null {
    return null;
}
