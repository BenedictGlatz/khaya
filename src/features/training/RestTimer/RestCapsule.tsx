/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatRest } from '@core/training';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { menuSurface } from '@theme/surfaces';
import { FONT_FAMILY } from '@theme/typography';
import type { RestFrame } from './restMotion';
import RestRing from './RestRing';

const WIDTH = 124;
// From ten minutes on the time has a figure more.
const WIDE_FROM_SECONDS = 600;
const WIDTH_WIDE = 142;
const HEIGHT = 56;
const RING_SIZE = 32;
const RING_LINE = 5;
const RING_LEFT = 14;

/**
 * Where the capsule's ring is, for the large one to fly to.
 * @param secondsLeft - The rest left, which decides how wide the capsule is
 * @returns Its middle, from the middle of the page and from the capsule's lower edge
 */
export const ringInCapsule = (secondsLeft: number): { x: number; bottom: number } =>
    ({ x: RING_LEFT + RING_SIZE / 2 - widthFor(secondsLeft) / 2, bottom: HEIGHT / 2 });

function widthFor(seconds: number): number {
    return seconds >= WIDE_FROM_SECONDS ? WIDTH_WIDE : WIDTH;
}

/** Props of {@link RestCapsule}. */
export interface RestCapsuleProps {
    /** How much of the rest is left, 1 to 0, and in seconds. */
    left: number;
    secondsLeft: number;
    frame: Pick<RestFrame, 'capsule' | 'capsuleFigures'>;
    /** Its lower edge, from that of the page. */
    bottom: number;
    /** While the large ring is still on its way here. */
    isRingAway?: boolean;
    label: string;
    /** Makes it large; left out while it moves. */
    onPress?: () => void;
}

/**
 * The rest made small: a ring and the time in a capsule above the bottom bar. A tap makes it large.
 * @param props - Component props, see {@link RestCapsuleProps}
 * @returns The capsule
 */
const RestCapsule = ({ left, secondsLeft, frame, bottom, isRingAway = false, label, onPress }: RestCapsuleProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const { opacity, scale, drop } = frame.capsule;
    return (
        <View style={[styles.place, { bottom }]} pointerEvents="box-none">
            <Pressable
                style={[styles.capsule, { width: widthFor(secondsLeft), opacity, transform: [{ translateY: drop }, { scale }] }]}
                onPress={onPress}
                disabled={!onPress}
                accessibilityRole="button"
                accessibilityLabel={label}
                testID="rest-capsule"
            >
                <View style={isRingAway ? styles.away : null}><RestRing left={left} radius={(RING_SIZE - RING_LINE) / 2} line={RING_LINE} size={RING_SIZE} /></View>
                <Text style={[styles.time, { opacity: frame.capsuleFigures }]}>{formatRest(secondsLeft)}</Text>
            </Pressable>
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    place: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
    capsule: { ...menuSurface(colors, isDarkMode), height: HEIGHT, borderRadius: HEIGHT / 2, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: RING_LEFT - 2 },
    away: { opacity: 0 },
    time: { fontFamily: FONT_FAMILY.display700, fontSize: 24, lineHeight: 28, fontVariant: ['tabular-nums'], color: colors.text },
});

export default RestCapsule;
