/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import HapticSwitch from '@shared/HapticSwitch';
import { CheckIcon, MinusIcon } from '@shared/icons';

// Diameters: the next meal on Start, a planned meal, the choice of a list, a tick-all box beside a title.
const SIZES = { large: 48, medium: 34, list: 30, small: 26 } as const;
const BORDER_WIDTH = 3;

/** How big a {@link CheckCircle} is drawn. */
export type CheckCircleSize = keyof typeof SIZES;

/** Props of {@link CheckCircle}. */
export interface CheckCircleProps {
    /** Ticked; `'mixed'` when only some of what it stands for is. */
    checked: boolean | 'mixed';
    /** Left out, the circle only shows the state: a row around it takes the tap. */
    onToggle?: () => void;
    /** What a screen reader announces, already translated; needed with `onToggle`. */
    label?: string;
    size?: CheckCircleSize;
    /** Draws the empty ring muted instead of in the accent, for a list of many circles. */
    quiet?: boolean;
    /** A tick the app set by itself (#565): paler than one the user set. */
    isAssumed?: boolean;
    testID?: string;
}

/**
 * The round tick of the design refresh (#243): an accent ring, filled with a
 * tick once checked, a minus while only partly. Its touch area is at least
 * 44 pt, and on the web a real switch lies over it for the iPhone's haptic tick.
 * @param props - Component props, see {@link CheckCircleProps}
 * @returns The check circle
 */
const CheckCircle = ({ checked, onToggle, label, size = 'medium', quiet = false, isAssumed = false, testID }: CheckCircleProps): ReactElement => {
    const { colors } = useTheme();
    const diameter = SIZES[size];
    const styles = createStyles(colors, diameter);
    const isChecked = checked === true;
    const isMixed = checked === 'mixed';
    // Reaches 44 pt around a smaller circle.
    const slop = Math.max(0, (MIN_TOUCH_TARGET - diameter) / 2);
    const iconSize = Math.round(diameter * 0.5);

    const circle = (
        <View style={[styles.circle, quiet && !isChecked ? styles.quiet : null, isChecked ? styles.filled : null, isMixed ? styles.mixed : null, isChecked && isAssumed ? styles.assumed : null]} testID={onToggle ? undefined : testID}>
            {isChecked ? <CheckIcon color={isAssumed ? colors.primaryText : colors.onPrimary} size={iconSize} strokeWidth={3} /> : null}
            {isMixed ? <MinusIcon color={colors.primaryText} size={iconSize} strokeWidth={3} /> : null}
            {/* Web only: a real switch under the finger, for the iPhone's haptic tick */}
            {onToggle ? <HapticSwitch checked={isChecked} onToggle={onToggle} label={label ?? ''} /> : null}
        </View>
    );
    if (!onToggle) return circle;

    return (
        <TouchableOpacity
            onPress={onToggle}
            hitSlop={{ top: slop, bottom: slop, left: slop, right: slop }}
            activeOpacity={0.7}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isMixed ? 'mixed' : isChecked }}
            accessibilityLabel={label}
            testID={testID}
        >
            {circle}
        </TouchableOpacity>
    );
};

const createStyles = (colors: ThemeColors, diameter: number) => StyleSheet.create({
    circle: {
        width: diameter,
        height: diameter,
        borderRadius: diameter / 2,
        borderWidth: BORDER_WIDTH,
        borderColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    filled: {
        backgroundColor: colors.primary,
    },
    quiet: {
        borderColor: colors.textMuted,
    },
    assumed: {
        borderColor: 'transparent',
        backgroundColor: colors.primarySoft,
    },
    mixed: {
        backgroundColor: colors.primarySoft,
    },
});

export default CheckCircle;
