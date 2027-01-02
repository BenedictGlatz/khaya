import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';

const SIZE = 260;
const STROKE = 16;
const MIDDLE = SIZE / 2;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Props of {@link TimerRing}. */
export interface TimerRingProps {
    /** How much time is left, 1 to 0. */
    left: number;
    /** In a quiet colour, while it is the partner's turn. */
    isQuiet?: boolean;
    /** The figures inside. */
    children: ReactNode;
}

/**
 * A ring that empties with the time left.
 * @param props - Component props, see {@link TimerRingProps}
 * @returns The ring
 */
const TimerRing = ({ left, isQuiet = false, children }: TimerRingProps): ReactElement => {
    const { colors } = useTheme();
    const circle = { cx: MIDDLE, cy: MIDDLE, r: RADIUS, fill: 'none', strokeWidth: STROKE };
    return (
        <View style={styles.ring}>
            <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
                <Circle {...circle} stroke={colors.track} />
                {left > 0 ? (
                    <Circle {...circle} stroke={isQuiet ? colors.textMuted : colors.primary} strokeLinecap="round" strokeDasharray={`${CIRCUMFERENCE * left} ${CIRCUMFERENCE}`} transform={`rotate(-90 ${MIDDLE} ${MIDDLE})`} />
                ) : null}
            </Svg>
            <View style={styles.middle}>{children}</View>
        </View>
    );
};

const styles = StyleSheet.create({
    ring: { width: SIZE, height: SIZE, alignSelf: 'center' },
    middle: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});

export default TimerRing;
