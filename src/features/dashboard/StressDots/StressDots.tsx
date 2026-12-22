/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { STRESS_LEVELS } from '@core/utils/stress';
import type { StressLevel } from '@core/utils/stress';
import scaleStrings from '@features/dashboard/StressScale/StressScale.i18n';

const DOT = 20;
/** The height a tile keeps free for the dots; their touch areas reach a little past it. */
export const STRESS_DOTS_HEIGHT = 25;
// On a tile over the whole width the dots stay together.
const MAX_WIDTH = 240;

/** Props of {@link StressDots}. */
export interface StressDotsProps {
    level: StressLevel | null;
    /** A tap on a dot; on the last filled one it clears the level with null. */
    onChange: (level: StressLevel | null) => void;
}

/**
 * The stress as five dots filled up to the level, to set with one tap on the small tile (#432).
 * @param props - Component props, see {@link StressDotsProps}
 * @returns The row of dots
 */
const StressDots = ({ level, onChange }: StressDotsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(scaleStrings);

    return (
        <View style={styles.row} accessibilityRole="radiogroup">
            {STRESS_LEVELS.map(value => (
                <Pressable
                    key={value}
                    onPress={() => onChange(value === level ? null : value)}
                    style={styles.touch}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: value === level }}
                    accessibilityLabel={t('choose', { level: value, name: t(`level_${value}`) })}
                    testID={`stress-dot-${value}`}
                >
                    <View style={[styles.dot, level !== null && value <= level ? styles.filled : null]} />
                </Pressable>
            ))}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        maxWidth: MAX_WIDTH,
    },
    // Each dot's share of the row takes its taps.
    touch: {
        flex: 1,
        height: MIN_TOUCH_TARGET,
        justifyContent: 'center',
    },
    dot: {
        width: DOT,
        height: DOT,
        borderRadius: DOT / 2,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceLight,
    },
    filled: {
        borderColor: colors.primary,
        backgroundColor: colors.primary,
    },
});

export default StressDots;
