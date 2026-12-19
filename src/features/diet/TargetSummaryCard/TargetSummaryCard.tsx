/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { DailyTargets } from '@core/calculations';
import { useTranslations } from '@i18n/useTranslations';
import { TargetIcon, WeekIcon } from '@features/diet/DietIcons';
import { MACRO_TOLERANCE_SHARE, targetStatus } from '@features/diet/plannerTotals';
import type { MacroTotals } from '@features/diet/plannerTotals';
import strings from './TargetSummaryCard.i18n';

/** Props of {@link TargetSummaryCard}. */
export interface TargetSummaryCardProps {
    title: string;
    /** 'day' shows a target, 'week' a calendar page. */
    icon: 'day' | 'week';
    /** What is planned. */
    totals: MacroTotals;
    targets: DailyTargets;
    /** How far off the calorie target still counts as a hit, in kcal. */
    calorieTolerance: number;
    /** A check box shown in place of the icon, ticking off the meals the card sums up (#245). */
    checkbox?: ReactElement | null;
    /** For tests: the card's id; its calorie figure gets `<testID>-calories`. */
    testID?: string;
}

/**
 * Planned calories and macros against their targets. A figure on target turns
 * green; calories over the target turn red.
 * @param props - Component props, see {@link TargetSummaryCardProps}
 * @returns The rendered card
 */
const TargetSummaryCard = ({ title, icon, totals, targets, calorieTolerance, checkbox, testID }: TargetSummaryCardProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    const calorieStatus = targetStatus(totals.calories, targets.calories, calorieTolerance);
    const calorieStyle = calorieStatus === 'hit' ? styles.hit : calorieStatus === 'over' ? styles.over : styles.neutral;
    const macros = [
        { key: 'protein', letter: t('proteinShort'), value: totals.protein, target: targets.protein },
        { key: 'carbs', letter: t('carbsShort'), value: totals.carbs, target: targets.carbs },
        { key: 'fat', letter: t('fatShort'), value: totals.fat, target: targets.fat },
    ];
    const Icon = icon === 'day' ? TargetIcon : WeekIcon;

    return (
        <View style={styles.card} testID={testID}>
            <View style={styles.titleRow}>
                {checkbox ?? <Icon color={colors.primaryText} />}
                <Text style={styles.title}>{title}</Text>
            </View>
            <Text style={styles.calories}>
                <Text style={[styles.bold, calorieStyle]} testID={testID ? `${testID}-calories` : undefined}>{Math.round(totals.calories)}</Text>
                {` / ${targets.calories} ${t('common:kcal')}`}
                {calorieStatus === 'hit' ? <Text accessibilityLabel={t('targetHit')}> ✅</Text> : null}
            </Text>
            <View style={styles.macroRow}>
                {macros.map(macro => {
                    const isHit = targetStatus(macro.value, macro.target, macro.target * MACRO_TOLERANCE_SHARE) === 'hit';
                    return (
                        <Text key={macro.key} style={styles.macro}>
                            <Text style={styles.macroLetter}>{macro.letter}: </Text>
                            <Text style={isHit ? [styles.bold, styles.hit] : styles.macroValue}>{Math.round(macro.value)}</Text>
                            /{macro.target}g
                        </Text>
                    );
                })}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        flex: 1,
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: 12,
        backgroundColor: colors.surface,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
        gap: 6,
    },
    title: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.primaryText,
    },
    calories: {
        fontSize: 13,
        marginBottom: 6,
        color: colors.textSecondary,
    },
    bold: {
        fontWeight: 'bold',
    },
    hit: {
        color: colors.success,
    },
    over: {
        color: colors.error,
    },
    neutral: {
        color: colors.textSecondary,
    },
    macroRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
    },
    macro: {
        fontSize: 12,
        color: colors.textSecondary,
    },
    macroLetter: {
        fontWeight: 'bold',
        color: colors.primaryText,
    },
    macroValue: {
        color: colors.text,
    },
});

export default TargetSummaryCard;
