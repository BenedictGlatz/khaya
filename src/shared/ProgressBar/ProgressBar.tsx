/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';

// Heights from the design: the calorie bar, and the thin bars under each macro.
const THICK_HEIGHT = 12;
const THIN_HEIGHT = 6;

/** Props of {@link ProgressBar}. */
export interface ProgressBarProps {
    /** How full the bar is, 0 to 1; more is shown as full. */
    progress: number;
    /** A paler part right after the fill: more of the same made in another way, 0 to 1. */
    also?: number;
    /** The fill's colour; the accent by default. */
    color?: string;
    /** A second, warning-coloured part after the fill: how far a target is overshot, 0 to 1. */
    over?: number;
    /** `thick` for the calorie bar, `thin` for the macros. */
    size?: 'thick' | 'thin';
    testID?: string;
}

/**
 * A rounded progress bar on the theme's track colour (#243).
 * @param props - Component props, see {@link ProgressBarProps}
 * @returns The bar
 */
const ProgressBar = ({ progress, also = 0, color, over = 0, size = 'thin', testID }: ProgressBarProps): ReactElement => {
    const { colors } = useTheme();
    const height = size === 'thick' ? THICK_HEIGHT : THIN_HEIGHT;
    const styles = createStyles(colors, height);
    const filled = Math.max(0, Math.min(1, progress));
    const alsoShare = Math.max(0, Math.min(1 - filled, also));
    const overShare = Math.max(0, Math.min(1, over));
    return (
        <View style={styles.track} testID={testID}>
            <View style={[styles.part, { width: `${filled * 100}%`, backgroundColor: color ?? colors.primary }]} />
            {alsoShare > 0 ? <View style={[styles.part, styles.also, { width: `${alsoShare * 100}%` }]} /> : null}
            {overShare > 0 ? <View style={[styles.part, { width: `${overShare * 100}%`, backgroundColor: colors.warning }]} /> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors, height: number) => StyleSheet.create({
    track: {
        flexDirection: 'row',
        gap: 2,
        height,
        borderRadius: height / 2,
        overflow: 'hidden',
        backgroundColor: colors.track,
    },
    also: {
        backgroundColor: colors.primary,
        opacity: 0.5,
    },
    part: {
        height: '100%',
        borderRadius: height / 2,
    },
});

export default ProgressBar;
