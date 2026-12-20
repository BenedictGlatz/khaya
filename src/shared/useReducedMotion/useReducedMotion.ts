import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Whether the device asks for less motion (iOS "Reduce Motion", Android "Remove animations", the
 * browser's prefers-reduced-motion): an animation that is only decoration then jumps to its end.
 * @returns True while the device asks for less motion
 */
export const useReducedMotion = (): boolean => {
    const [reduced, setReduced] = useState(false);
    useEffect(() => {
        let mounted = true;
        AccessibilityInfo.isReduceMotionEnabled()
            .then((enabled) => {
                if (mounted) setReduced(enabled);
            })
            .catch(() => undefined);
        const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
        return () => {
            mounted = false;
            subscription?.remove();
        };
    }, []);
    return reduced;
};
