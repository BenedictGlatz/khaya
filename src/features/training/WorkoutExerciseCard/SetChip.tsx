/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { CheckIcon } from '@shared/icons';
import { useReducedMotion } from '@shared/useReducedMotion';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';

const SIZE = 46;
const NOW_HEIGHT = 58;
const TURN_MS = 400;
// How long the button takes to light up after the rest.
const WAKE_MS = 250;
const TURN = Easing.bezier(0.4, 0, 0.2, 1);
const PULSE_MS = 600;
const PULSE_SCALE = 1.05;
const HALO_WIDTH = 14;
/** How strong the accent is behind a set that is done. */
export const DONE_FILL = { dark: 0.3, light: 0.38 } as const;

/** Props of {@link SetChip}. */
export interface SetChipProps {
    /** Done, the one to do now, or a later one. */
    is: 'done' | 'now' | 'later';
    /** What it says as the button to tick it off, and as a circle still to come. */
    label: string;
    shortLabel: string;
    accessibilityLabel: string;
    accessibilityHint?: string;
    /** Ticks it off, or takes it back; a later set waits for its turn. */
    onPress: () => void;
    /** Another number lets it light up once: its rest is over. */
    pulse: number;
    /** The rest before it still runs: the button stays quiet until then, but can be used. */
    isResting: boolean;
    testID: string;
}

/**
 * A set in the row: the one to do now is a wide button that ticks itself off, then it shrinks to a tick and the next one widens.
 * That one is only an outline as long as the rest runs, so a filled button always means that it is time.
 * @param props - Component props, see {@link SetChipProps}
 * @returns The set
 */
const SetChip = ({ is, label, shortLabel, accessibilityLabel, accessibilityHint, onPress, pulse, isResting, testID }: SetChipProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const isReduced = useReducedMotion();
    // How much it is the one to do now, and how much it is done.
    const now = useRef(new Animated.Value(is === 'now' ? 1 : 0)).current;
    const done = useRef(new Animated.Value(is === 'done' ? 1 : 0)).current;
    // How quiet the button is, for the rest before it.
    const isQuiet = isResting && is !== 'done';
    const quiet = useRef(new Animated.Value(isQuiet ? 1 : 0)).current;
    const beat = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const turn = (value: Animated.Value, toValue: number): Animated.CompositeAnimation =>
            Animated.timing(value, { toValue, duration: isReduced ? 0 : TURN_MS, easing: TURN, useNativeDriver: false });
        const turning = Animated.parallel([turn(now, is === 'now' ? 1 : 0), turn(done, is === 'done' ? 1 : 0)]);
        turning.start();
        return () => turning.stop();
    }, [is, now, done, isReduced]);

    useEffect(() => {
        // Quiet at once, so that it does not turn green on its way there.
        const waking = Animated.timing(quiet, { toValue: isQuiet ? 1 : 0, duration: isQuiet || isReduced ? 0 : WAKE_MS, easing: TURN, useNativeDriver: false });
        waking.start();
        return () => waking.stop();
    }, [isQuiet, quiet, isReduced]);

    useEffect(() => {
        if (pulse === 0 || is !== 'now' || isReduced) return undefined;
        beat.setValue(0);
        const beating = Animated.timing(beat, { toValue: 1, duration: PULSE_MS, easing: Easing.out(Easing.quad), useNativeDriver: false });
        beating.start(() => beat.setValue(0));
        return () => beating.stop();
    // Only a new number lights it up, not that it becomes the one to do.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
    }, [pulse]);

    const doneFill = isDarkMode ? DONE_FILL.dark : DONE_FILL.light;
    const awake = Animated.multiply(now, Animated.subtract(1, quiet));
    const later = Animated.subtract(1, Animated.add(now, done));
    // Half way there is neither the word nor the tick, or one would show through the other.
    const lateIn = { inputRange: [0, 0.55, 1], outputRange: [0, 0, 1] };
    const tick = (color: string, size: number): ReactElement => <CheckIcon color={color} size={size} strokeWidth={3.4} />;
    const button = (color: string): ReactElement => (
        <View style={styles.button}>
            {tick(color, 20)}
            <Text style={[styles.label, { color }]} numberOfLines={1}>{label}</Text>
        </View>
    );
    const scale = beat.interpolate({ inputRange: [0, 0.35, 1], outputRange: [1, PULSE_SCALE, 1] });
    const halo = beat.interpolate({ inputRange: [0, 1], outputRange: [0, -HALO_WIDTH] });

    return (
        <Animated.View style={[styles.place, { flexGrow: now, height: now.interpolate({ inputRange: [0, 1], outputRange: [SIZE, NOW_HEIGHT] }), transform: [{ scale }] }]}>
            <Animated.View
                pointerEvents="none"
                style={[styles.halo, { top: halo, bottom: halo, left: halo, right: halo, opacity: beat.interpolate({ inputRange: [0, 0.01, 1], outputRange: [0, 0.45, 0] }) }]}
            />
            <Pressable
                style={styles.chip}
                onPress={is === 'later' ? undefined : withTapFeedback(onPress)}
                accessibilityRole={is === 'later' ? 'text' : 'checkbox'}
                aria-checked={is === 'later' ? undefined : is === 'done'}
                accessibilityLabel={accessibilityLabel}
                accessibilityHint={accessibilityHint}
                testID={testID}
            >
                <Animated.View style={[styles.layer, styles.rim, { opacity: Animated.add(later, Animated.multiply(now, quiet)) }]} />
                <Animated.View style={[styles.layer, { opacity: later }]}><Text style={styles.number} numberOfLines={1}>{shortLabel}</Text></Animated.View>
                <Animated.View style={[styles.layer, styles.fill, { opacity: Animated.add(awake, Animated.multiply(done, doneFill)) }]} />
                <Animated.View style={[styles.layer, { opacity: done.interpolate(lateIn) }]}>{tick(colors.primaryText, 21)}</Animated.View>
                <Animated.View style={[styles.layer, { opacity: Animated.multiply(now.interpolate(lateIn), quiet) }]} aria-hidden>{button(colors.textSecondary)}</Animated.View>
                <Animated.View style={[styles.layer, { opacity: Animated.multiply(now.interpolate(lateIn), Animated.subtract(1, quiet)) }]}>{button(colors.onPrimary)}</Animated.View>
                {is === 'later' ? null : <HapticTap />}
            </Pressable>
        </Animated.View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // One of them grows into all the room there is, and while two change places they share it.
    place: { flexShrink: 0, flexBasis: SIZE, minWidth: SIZE },
    chip: { flex: 1, borderRadius: NOW_HEIGHT / 2, overflow: 'hidden' },
    layer: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
    rim: { borderWidth: SMALL_EDGE_WIDTH, borderColor: colors.edge, borderRadius: NOW_HEIGHT / 2 },
    fill: { backgroundColor: colors.primary },
    halo: { position: 'absolute', borderRadius: NOW_HEIGHT, backgroundColor: colors.primary },
    number: { fontFamily: FONT_FAMILY.display700, fontSize: 19, color: colors.textSecondary },
    button: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    label: TEXT.meal,
});

export default SetChip;
