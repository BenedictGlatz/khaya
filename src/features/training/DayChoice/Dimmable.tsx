import React, { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated } from 'react-native';
import type { ViewProps } from 'react-native';
import { useReducedMotion } from '@shared/useReducedMotion';

const DIMMED = 0.45;
const FADE_MS = 140;

/** Props of {@link Dimmable}. */
export interface DimmableProps extends ViewProps {
    /** Steps back behind the choice of another day. */
    isDimmed: boolean;
}

/**
 * A row that turns pale while the choice of another day is open. Its key can still be pressed.
 * @param props - Component props, see {@link DimmableProps}
 * @returns The row
 */
const Dimmable = ({ isDimmed, style, ...others }: DimmableProps): ReactElement => {
    const opacity = useRef(new Animated.Value(isDimmed ? DIMMED : 1)).current;
    const isStill = useReducedMotion();
    useEffect(() => {
        const toValue = isDimmed ? DIMMED : 1;
        if (isStill) opacity.setValue(toValue);
        else Animated.timing(opacity, { toValue, duration: FADE_MS, useNativeDriver: false }).start();
    }, [isDimmed, isStill, opacity]);
    return <Animated.View style={[style, { opacity }]} {...others} />;
};

export default Dimmable;
