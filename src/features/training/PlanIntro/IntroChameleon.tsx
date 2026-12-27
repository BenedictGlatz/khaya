import React, { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, StyleSheet } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { chameleonTones, rigMouth, rigShapes } from '@shared/Chameleon';
import type { RigPose } from '@shared/Chameleon';
import { useReducedMotion } from '@shared/useReducedMotion';
import { useTheme } from '@theme/ThemeContext';

const SCALE = 1.25;
// The figure's own box: feet at the bottom, its middle where it turns.
const HALF_WIDTH = 75;
const HEIGHT = 104;
const FEET_ROOM = 3;
const NOD_DEGREES = 3;
const NOD_MS = 1400;
// It looks right, at what it says.
const POSE: RigPose = { turn: 0, stepPhase: 0, stepAmount: 0, bob: 0, sway: 0, tongue: 0, look: 0, eyesOpen: 1, strain: 0, sweatPhase: 0 };

/** Where its mouth is, from the middle of its feet. */
export const INTRO_MOUTH = { x: rigMouth(POSE).x * SCALE, y: rigMouth(POSE).y * SCALE };

/** Props of {@link IntroChameleon}. */
export interface IntroChameleonProps {
    /** Where it stands: the middle of its feet. */
    x: number;
    y: number;
}

/**
 * The chameleon that speaks in the introduction, nodding softly.
 * @param props - Component props, see {@link IntroChameleonProps}
 * @returns The figure
 */
const IntroChameleon = ({ x, y }: IntroChameleonProps): ReactElement => {
    const { colors } = useTheme();
    const isStill = useReducedMotion();
    // -1 back, 1 forward.
    const nod = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        if (isStill) return undefined;
        const to = (toValue: number): Animated.CompositeAnimation => Animated.timing(nod, { toValue, duration: NOD_MS, useNativeDriver: false });
        const loop = Animated.loop(Animated.sequence([to(1), to(0), to(-1), to(0)]));
        loop.start();
        return () => loop.stop();
    }, [nod, isStill]);
    const rotate = nod.interpolate({ inputRange: [-1, 1], outputRange: [`-${NOD_DEGREES}deg`, `${NOD_DEGREES}deg`] });
    return (
        <Animated.View style={[styles.figure, { left: x - HALF_WIDTH * SCALE, top: y - HEIGHT * SCALE, transform: [{ rotate }] }]} aria-hidden>
            <Svg width={2 * HALF_WIDTH * SCALE} height={(HEIGHT + FEET_ROOM) * SCALE} viewBox={`${-HALF_WIDTH} ${-HEIGHT} ${2 * HALF_WIDTH} ${HEIGHT + FEET_ROOM}`}>
                {rigShapes(POSE, chameleonTones(colors.primary)).map(({ offsetY, ...shape }, index) => (
                    <G key={index} transform={`translate(0 ${offsetY})`}><Path {...shape} strokeLinecap="round" strokeLinejoin="round" /></G>
                ))}
            </Svg>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    figure: { position: 'absolute', transformOrigin: '50% 100%', pointerEvents: 'none' },
});

export default IntroChameleon;
