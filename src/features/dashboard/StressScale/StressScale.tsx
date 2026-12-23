/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { STRESS_LEVELS } from '@core/utils/stress';
import type { StressLevel } from '@core/utils/stress';
import strings from './StressScale.i18n';

const CHIP = 44;
const SMALL_CHIP = 34;

/** Props of {@link StressScale}. */
export interface StressScaleProps {
    /** The level chosen, or null for none. */
    level: StressLevel | null;
    /** A tap on a level; on the chosen one it clears it with null. */
    onChange: (level: StressLevel | null) => void;
    /** Smaller chips, for a row of a list. */
    small?: boolean;
    /** testID of the row; each chip gets `-<level>` after it. */
    testID?: string;
}

/**
 * The five stress levels as round chips, 1 (relaxed) to 5 (very stressful)
 * (#317). The chosen one is filled with the accent.
 * @param props - Component props, see {@link StressScaleProps}
 * @returns The row of chips
 */
const StressScale = ({ level, onChange, small = false, testID }: StressScaleProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors, small ? SMALL_CHIP : CHIP);
    const { t } = useTranslations(strings);

    return (
        <View style={styles.row} testID={testID}>
            {STRESS_LEVELS.map(value => {
                const chosen = value === level;
                return (
                    <Pressable
                        key={value}
                        onPress={withTapFeedback(() => onChange(chosen ? null : value))}
                        style={[styles.chip, chosen && styles.chosen]}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: chosen }}
                        accessibilityLabel={t('choose', { level: value, name: t(`level_${value}`) })}
                        testID={testID ? `${testID}-${value}` : undefined}
                    >
                        <Text style={[styles.number, chosen && styles.chosenNumber]}>{value}</Text>
                        <HapticTap />
                    </Pressable>
                );
            })}
        </View>
    );
};

const createStyles = (colors: ThemeColors, size: number) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 8,
    },
    chip: {
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceLight,
    },
    chosen: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    number: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: size / 2.4,
        color: colors.text,
    },
    chosenNumber: {
        color: colors.onPrimary,
    },
});

export default StressScale;
