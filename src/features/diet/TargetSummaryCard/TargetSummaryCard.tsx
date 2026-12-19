/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { calorieBar } from '@core/calculations';
import type { DailyTargets } from '@core/calculations';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import ProgressBar from '@shared/ProgressBar';
import { CheckIcon } from '@shared/icons';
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
 * Planned calories and macros against their targets (#243): the calories large
 * with a bar, then the three macros. A figure on target turns to the accent
 * and gets a tick; calories over the target turn to the warning colour.
 * @param props - Component props, see {@link TargetSummaryCardProps}
 * @returns The rendered card
 */
const TargetSummaryCard = ({ title, icon, totals, targets, calorieTolerance, checkbox, testID }: TargetSummaryCardProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const number = (value: number): string => Math.round(value).toLocaleString(language);

    const calorieStatus = targetStatus(totals.calories, targets.calories, calorieTolerance);
    const calorieStyle = calorieStatus === 'hit' ? styles.hit : calorieStatus === 'over' ? styles.over : null;
    const bar = calorieBar(totals.calories, targets.calories, calorieTolerance);

    const macros = [
        { key: 'protein', letter: t('proteinShort'), value: totals.protein, target: targets.protein, color: colors.protein },
        { key: 'carbs', letter: t('carbsShort'), value: totals.carbs, target: targets.carbs, color: colors.carbs },
        { key: 'fat', letter: t('fatShort'), value: totals.fat, target: targets.fat, color: colors.fat },
    ];
    const Icon = icon === 'day' ? TargetIcon : WeekIcon;

    return (
        <Card compact style={styles.card} testID={testID}>
            <View style={styles.titleRow}>
                {checkbox ?? <Icon color={colors.primaryText} />}
                <Text style={styles.title} numberOfLines={1}>{title}</Text>
            </View>

            <View style={styles.calorieRow}>
                <Text style={[styles.calories, calorieStyle]} testID={testID ? `${testID}-calories` : undefined}>{Math.round(totals.calories)}</Text>
                <Text style={styles.calorieTarget} numberOfLines={1}>{`/ ${number(targets.calories)} ${t('common:kcal')}`}</Text>
                {calorieStatus === 'hit' ? (
                    <View accessible accessibilityLabel={t('targetHit')}>
                        <CheckIcon color={colors.primaryText} size={14} strokeWidth={3} />
                    </View>
                ) : null}
            </View>
            <ProgressBar progress={bar.filled} over={bar.over} />

            <View style={styles.macroRow}>
                {macros.map(macro => {
                    const isHit = targetStatus(macro.value, macro.target, macro.target * MACRO_TOLERANCE_SHARE) === 'hit';
                    return (
                        <Text key={macro.key} style={styles.macro}>
                            <Text style={[styles.macroLetter, { color: macro.color }]}>{macro.letter} </Text>
                            <Text style={isHit ? styles.macroHit : styles.macroValue}>{Math.round(macro.value)}</Text>
                            /{macro.target}
                        </Text>
                    );
                })}
            </View>
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        flex: 1,
        gap: 8,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        minHeight: 26,
    },
    title: {
        ...TEXT.label,
        flexShrink: 1,
        color: colors.textSecondary,
    },
    calorieRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 4,
    },
    calories: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 22,
        color: colors.text,
    },
    calorieTarget: {
        ...TEXT.label,
        flexShrink: 1,
        color: colors.textMuted,
    },
    hit: {
        color: colors.primaryText,
    },
    over: {
        color: colors.warning,
    },
    macroRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: 8,
        rowGap: 2,
    },
    macro: {
        ...TEXT.axis,
        color: colors.textMuted,
    },
    macroLetter: {
        fontFamily: FONT_FAMILY.body800,
    },
    macroValue: {
        color: colors.text,
    },
    macroHit: {
        fontFamily: FONT_FAMILY.body800,
        color: colors.primaryText,
    },
});

export default TargetSummaryCard;
