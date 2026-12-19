/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { Nutrition } from '@core/calculations';
import type { DayNutritionEntry } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import { CheckIcon } from '@shared/icons';
import type { DailyTargets } from '@core/calculations';
import strings from './TodayCard.i18n';
import HapticSwitch from '@shared/HapticSwitch';

type Styles = ReturnType<typeof createStyles>;

/** Props of {@link TodayCard}. */
export interface TodayCardProps {
    /** The next meal not yet checked off, if any. */
    nextMeal: DayNutritionEntry | null;
    /** Calories and macros eaten so far, or planned when `countsPlanned`. */
    consumed: Nutrition;
    /** The figures are the day's plan, counted as eaten (Settings → General, #245). */
    countsPlanned?: boolean;
    /** The day's calorie and macro targets. */
    targets: DailyTargets;
    /** Whether the day has any planned meals. */
    hasPlan?: boolean;
    /** Whether the day is still being read. */
    isLoading?: boolean;
    /** Checks a meal off, by its entry id. */
    onToggleMeal: (entryId: string) => void;
}

interface NutrientStatProps {
    label: string;
    value: number;
    target: number;
    unit: string;
    color: string;
    styles: Styles;
}

// One consumed-versus-target figure with a small bar under it.
const NutrientStat = ({ label, value, target, unit, color, styles }: NutrientStatProps): ReactElement => {
    // A target of zero would make the ratio meaningless, so show an empty bar.
    const ratio = target > 0 ? Math.min(value / target, 1) : 0;

    return (
        <View style={styles.stat}>
            <Text style={[styles.statValue, { color }]}>{Math.round(value)}{unit}</Text>
            <Text style={styles.statTarget}>/ {Math.round(target)}{unit}</Text>
            <Text style={styles.statLabel}>{label}</Text>
            <View style={styles.statTrack}>
                <View style={[styles.statFill, { width: `${ratio * 100}%`, backgroundColor: color }]} />
            </View>
        </View>
    );
};

/**
 * Today's quick overview: the next meal to check off, plus calories and macros
 * eaten against the day's targets.
 * @param props - Component props, see {@link TodayCardProps}
 * @returns The rendered card
 */
const TodayCard = ({
    nextMeal,
    consumed,
    countsPlanned = false,
    targets,
    hasPlan = true,
    isLoading = false,
    onToggleMeal,
}: TodayCardProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    const renderNextMeal = (): ReactElement => {
        if (isLoading) {
            return <ActivityIndicator size="small" color={colors.primaryText} />;
        }
        if (!hasPlan) {
            return <Text style={styles.emptyText}>{t('nothingPlanned')}</Text>;
        }
        if (!nextMeal) {
            return <Text style={styles.emptyText}>{t('allDone')}</Text>;
        }
        return (
            <View>
                <TouchableOpacity
                    style={styles.mealRow}
                    onPress={() => onToggleMeal(nextMeal.entryId)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: false }}
                    accessibilityLabel={t('markEaten', { meal: nextMeal.dishName })}
                >
                    <View style={styles.checkbox} />
                    <View style={styles.mealText}>
                        <Text style={styles.mealName} numberOfLines={1}>{nextMeal.dishName}</Text>
                        <Text style={styles.mealMeta}>
                            {Math.round(nextMeal.calories)} {t('common:kcal')}
                        </Text>
                    </View>
                    <CheckIcon color={colors.textMuted} size={16} strokeWidth={3} />
                </TouchableOpacity>
                {/* Web only: a real switch under the finger, for the iPhone's haptic tick */}
                <HapticSwitch
                    checked={false}
                    onToggle={() => onToggleMeal(nextMeal.entryId)}
                    label={t('markEaten', { meal: nextMeal.dishName })}
                />
            </View>
        );
    };

    const stats = [
        { key: 'calories', label: t('common:calories'), value: consumed.calories, target: targets.calories, unit: '', color: colors.primaryText },
        { key: 'protein', label: t('common:protein'), value: consumed.protein, target: targets.protein, unit: 'g', color: colors.protein },
        { key: 'carbs', label: t('common:carbs'), value: consumed.carbs, target: targets.carbs, unit: 'g', color: colors.carbs },
        { key: 'fat', label: t('common:fat'), value: consumed.fat, target: targets.fat, unit: 'g', color: colors.fat },
    ];

    return (
        <View style={styles.container}>
            <Text style={styles.heading}>{t('title')}</Text>

            <Text style={styles.sectionLabel}>{t('nextMeal')}</Text>
            {renderNextMeal()}

            {countsPlanned ? <Text style={styles.sectionLabel} testID="today-counts-planned">{t('countedAsPlanned')}</Text> : null}
            <View style={styles.statsRow}>
                {stats.map(({ key, ...stat }) => <NutrientStat key={key} {...stat} styles={styles} />)}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        backgroundColor: colors.surface,
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
    },
    heading: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 12,
    },
    sectionLabel: {
        fontSize: 12,
        color: colors.textSecondary,
        marginBottom: 6,
    },
    mealRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surfaceLight,
        borderRadius: 12,
        padding: 12,
    },
    checkbox: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: colors.primary,
        marginRight: 12,
    },
    mealText: {
        flex: 1,
    },
    mealName: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
    },
    mealMeta: {
        fontSize: 12,
        color: colors.textSecondary,
        marginTop: 2,
    },
    emptyText: {
        fontSize: 14,
        color: colors.textMuted,
        paddingVertical: 12,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 16,
    },
    stat: {
        flex: 1,
        alignItems: 'center',
    },
    statValue: {
        fontSize: 17,
        fontWeight: 'bold',
    },
    statTarget: {
        fontSize: 11,
        color: colors.textMuted,
        marginTop: 1,
    },
    statLabel: {
        fontSize: 11,
        color: colors.textSecondary,
        marginTop: 2,
        marginBottom: 6,
    },
    statTrack: {
        width: '75%',
        height: 4,
        borderRadius: 2,
        overflow: 'hidden',
        backgroundColor: colors.surfaceLight,
    },
    statFill: {
        height: '100%',
        borderRadius: 2,
    },
});

export default TodayCard;
