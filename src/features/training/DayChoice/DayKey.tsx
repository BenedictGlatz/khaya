/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { useReducedMotion } from '@shared/useReducedMotion';
import { useTheme } from '@theme/ThemeContext';
import { mixColors } from '@theme/colorMix';
import type { ThemeColors } from '@theme/colors';
import { CARD_EDGE_WIDTH, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { FONT_FAMILY } from '@theme/typography';

/** The size of a key and its corners. */
export const DAY_KEY_WIDTH = 48;
export const DAY_KEY_HEIGHT = 46;
export const DAY_KEY_RADIUS = 16;

// How far it goes down: its thick lower edge becomes as thin as the others.
const TRAVEL = CARD_EDGE_WIDTH - SMALL_EDGE_WIDTH;
// The accent's rim is this much darker than its fill.
const RIM_INTO_BLACK = 0.28;
const PRESS_MS = 90;
const HOLD_MS = 220;
const PAUSE_MS = 900;

/** Props of {@link DayKey}. */
export interface DayKeyProps {
    /** A weekday's two letters or the number of a day. */
    label: string;
    isToday: boolean;
    /** Whether nothing is trained then. */
    isRest?: boolean;
    /** It presses itself now and then, to show that it can be pressed. */
    isNudging?: boolean;
    onPress: () => void;
    accessibilityLabel: string;
    testID: string;
}

/**
 * A day in the schedule as a key to press: it opens the choice of that day's trainings.
 * @param props - Component props, see {@link DayKeyProps}
 * @returns The key
 */
const DayKey = ({ label, isToday, isRest = false, isNudging = false, onPress, accessibilityLabel, testID }: DayKeyProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const isStill = useReducedMotion();
    // 0 up, 1 pressed.
    const press = useRef(new Animated.Value(0)).current;
    const move = (toValue: number): void => {
        if (isStill) press.setValue(toValue);
        else Animated.timing(press, { toValue, duration: PRESS_MS, useNativeDriver: false }).start();
    };

    const nudges = isNudging && !isStill;
    useEffect(() => {
        if (!nudges) return undefined;
        const step = (toValue: number, delay: number): Animated.CompositeAnimation => Animated.timing(press, { toValue, delay, duration: PRESS_MS, useNativeDriver: false });
        const loop = Animated.loop(Animated.sequence([step(1, PAUSE_MS), step(0, HOLD_MS)]));
        loop.start();
        return () => {
            loop.stop();
            press.setValue(0);
        };
    }, [nudges, press]);

    const motion = {
        marginTop: press.interpolate({ inputRange: [0, 1], outputRange: [0, TRAVEL] }),
        height: press.interpolate({ inputRange: [0, 1], outputRange: [DAY_KEY_HEIGHT, DAY_KEY_HEIGHT - TRAVEL] }),
        borderBottomWidth: press.interpolate({ inputRange: [0, 1], outputRange: [CARD_EDGE_WIDTH, SMALL_EDGE_WIDTH] }),
    };
    return (
        <Pressable
            style={styles.touch}
            onPress={withTapFeedback(onPress)}
            onPressIn={() => move(1)}
            onPressOut={() => move(0)}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            aria-expanded={false}
            testID={testID}
        >
            <Animated.View style={[styles.key, isToday ? styles.today : null, motion]}>
                <Text selectable={false} style={[styles.label, isRest ? styles.restLabel : null, isToday ? styles.todayLabel : null]}>{label}</Text>
            </Animated.View>
            <HapticTap />
        </Pressable>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    touch: { width: DAY_KEY_WIDTH, height: DAY_KEY_HEIGHT },
    key: {
        borderRadius: DAY_KEY_RADIUS, borderWidth: SMALL_EDGE_WIDTH, borderColor: colors.edge, backgroundColor: colors.surfaceLight,
        alignItems: 'center', justifyContent: 'center',
    },
    today: { backgroundColor: colors.primary, borderColor: mixColors(colors.primary, '#000000', RIM_INTO_BLACK) },
    label: { fontFamily: FONT_FAMILY.display600, fontSize: 17, color: colors.text },
    restLabel: { color: colors.textSecondary },
    todayLabel: { color: colors.onPrimary },
});

export default DayKey;
