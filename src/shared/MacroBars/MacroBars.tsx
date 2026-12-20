/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import ProgressBar from '@shared/ProgressBar';
import strings from './MacroBars.i18n';

/** Grams of the three macros. */
export interface MacroGrams {
    protein: number;
    carbs: number;
    fat: number;
}

/** Props of {@link MacroBars}. */
export interface MacroBarsProps {
    /** What is eaten or planned. */
    values: MacroGrams;
    /** The targets the bars fill up to: minimums to reach, so shown with a ≥ (#318). */
    targets: MacroGrams;
    testID?: string;
}

/**
 * Protein, carbs and fat side by side (#243): each with its grams against the
 * target, a minimum to reach (#318), and a thin bar in the macro's colour.
 * @param props - Component props, see {@link MacroBarsProps}
 * @returns The three columns
 */
const MacroBars = ({ values, targets, testID }: MacroBarsProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const number = (value: number): string => Math.round(value).toLocaleString(language);

    const macros = [
        { key: 'protein', label: t('common:protein'), value: values.protein, target: targets.protein, color: colors.protein },
        { key: 'carbs', label: t('carbsShort'), value: values.carbs, target: targets.carbs, color: colors.carbs },
        { key: 'fat', label: t('common:fat'), value: values.fat, target: targets.fat, color: colors.fat },
    ];

    return (
        <View style={styles.row} testID={testID}>
            {macros.map(macro => (
                <View key={macro.key} style={styles.macro}>
                    <Text style={styles.label}>{macro.label}</Text>
                    <Text style={styles.value}>
                        {number(macro.value)}<Text style={styles.target}> / {t('atLeast', { grams: number(macro.target) })}</Text>
                    </Text>
                    {/* A target of zero would make the ratio meaningless, so the bar stays empty. */}
                    <ProgressBar progress={macro.target > 0 ? macro.value / macro.target : 0} color={macro.color} />
                </View>
            ))}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        gap: 14,
    },
    macro: {
        flex: 1,
        gap: 6,
    },
    label: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    value: {
        ...TEXT.link,
        color: colors.text,
    },
    target: {
        fontFamily: FONT_FAMILY.body700,
        color: colors.textMuted,
    },
});

export default MacroBars;
