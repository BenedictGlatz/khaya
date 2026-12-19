/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { CARD_PADDING, cardSurface, smallSurface } from '@theme/surfaces';
import type { Nutrition, DailyTargets } from '@core/calculations';
import type { DayNutritionEntry } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import { CheckIcon } from '@shared/icons';
import HapticSwitch from '@shared/HapticSwitch';
import SectionHeader from '@shared/SectionHeader';
import MealArt, { mealArtKindOf } from '@features/dashboard/MealArt';
import { calorieBar, calorieStatus } from './todayCalories';
import strings from './TodayCard.i18n';

// Sizes from the design: the picture frame and the check circle beside the next meal.
const MEAL_FRAME_SIZE = 64;
const MEAL_ART_SIZE = 44;
const CHECK_SIZE = 48;
const CHECK_BORDER = 3;
const CALORIE_BAR_HEIGHT = 12;
const MACRO_BAR_HEIGHT = 6;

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
    /** How many kcal off the target still count as on target (Settings → Profile & goals). */
    calorieTolerance?: number;
    /** Whether the day has any planned meals. */
    hasPlan?: boolean;
    /** Whether the day is still being read. */
    isLoading?: boolean;
    /** Checks a meal off, by its entry id. */
    onToggleMeal: (entryId: string) => void;
    /** Opens the planner. Left out, the section has no link. */
    onOpenPlanner?: () => void;
}

/**
 * Today on Start (#243): the next meal to check off, then the calories eaten
 * against the target (left, on target or too many) and the three macros.
 * @param props - Component props, see {@link TodayCardProps}
 * @returns The rendered section
 */
const TodayCard = ({
    nextMeal,
    consumed,
    countsPlanned = false,
    targets,
    calorieTolerance = 0,
    hasPlan = true,
    isLoading = false,
    onToggleMeal,
    onOpenPlanner,
}: TodayCardProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors, isDarkMode);
    const number = (value: number): string => Math.round(value).toLocaleString(language);

    const slotName = (slot: string): string => {
        const kind = mealArtKindOf(slot);
        return t(kind);
    };

    const renderNextMeal = (): ReactElement => {
        if (isLoading) return <ActivityIndicator size="small" color={colors.primaryText} />;
        if (!hasPlan) return <Text style={styles.emptyText}>{t('nothingPlanned')}</Text>;
        if (!nextMeal) {
            return (
                <View style={styles.mealRow}>
                    <View style={[styles.frame, styles.doneFrame]}>
                        <CheckIcon color={colors.primaryText} size={30} strokeWidth={2.8} />
                    </View>
                    <View style={styles.mealText}>
                        <Text style={styles.mealName}>{t('allDone')}</Text>
                        <Text style={styles.mealMeta}>{t('allDoneSub')}</Text>
                    </View>
                </View>
            );
        }
        const label = t('markEaten', { meal: nextMeal.dishName });
        return (
            <TouchableOpacity
                style={styles.mealRow}
                onPress={() => onToggleMeal(nextMeal.entryId)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: false }}
                accessibilityLabel={label}
            >
                <View style={[styles.frame, smallSurface(colors)]}>
                    <MealArt kind={mealArtKindOf(nextMeal.mealSlot)} size={MEAL_ART_SIZE} />
                </View>
                <View style={styles.mealText}>
                    <Text style={styles.label}>{t('nextMeal')}</Text>
                    <Text style={styles.mealName} numberOfLines={2}>{nextMeal.dishName}</Text>
                    <Text style={styles.mealMeta}>{t('mealMeta', { slot: slotName(nextMeal.mealSlot), kcal: number(nextMeal.calories) })}</Text>
                </View>
                {/* Web only: a real switch over the circle, for the iPhone's haptic tick. Laid over the
                    whole row it would show in Safari as a faint patch behind the text. */}
                <View style={styles.check}>
                    <HapticSwitch checked={false} onToggle={() => onToggleMeal(nextMeal.entryId)} label={label} />
                </View>
            </TouchableOpacity>
        );
    };

    const status = calorieStatus(consumed.calories, targets.calories, calorieTolerance);
    const bar = calorieBar(consumed.calories, targets.calories, calorieTolerance);
    const statusText = status.kind === 'onTarget' ? t('onTarget') : t(status.kind, { kcal: number(status.kcal) });

    const macros = [
        { key: 'protein', label: t('common:protein'), value: consumed.protein, target: targets.protein, color: colors.protein },
        { key: 'carbs', label: t('carbsShort'), value: consumed.carbs, target: targets.carbs, color: colors.carbs },
        { key: 'fat', label: t('common:fat'), value: consumed.fat, target: targets.fat, color: colors.fat },
    ];

    return (
        <View style={styles.section}>
            <SectionHeader title={t('title')} actionLabel={t('toPlanner')} onAction={onOpenPlanner} actionTestID="today-to-planner">
                {countsPlanned ? (
                    <View style={styles.tag}>
                        <Text style={styles.tagText} testID="today-counts-planned">{t('countedAsPlanned')}</Text>
                    </View>
                ) : null}
            </SectionHeader>

            <View style={styles.card}>
                {renderNextMeal()}
                <View style={styles.divider} />

                <View style={styles.calorieBlock}>
                    <View style={styles.calorieRow}>
                        <Text style={styles.calories}>{number(consumed.calories)}</Text>
                        <Text style={styles.calorieTarget}>{t('ofTarget', { target: number(targets.calories) })}</Text>
                        <Text style={[styles.status, status.kind === 'over' ? styles.statusOver : null]} testID="today-calorie-status">{statusText}</Text>
                    </View>
                    <View style={styles.calorieTrack}>
                        <View style={[styles.calorieFill, { width: `${bar.filled * 100}%` }]} />
                        {bar.over > 0 ? <View style={[styles.calorieOver, { width: `${bar.over * 100}%` }]} /> : null}
                    </View>
                </View>

                <View style={styles.macroRow}>
                    {macros.map(macro => {
                        // A target of zero would make the ratio meaningless, so show an empty bar.
                        const ratio = macro.target > 0 ? Math.min(macro.value / macro.target, 1) : 0;
                        return (
                            <View key={macro.key} style={styles.macro}>
                                <Text style={styles.macroLabel}>{macro.label}</Text>
                                <Text style={styles.macroValue}>
                                    {number(macro.value)}<Text style={styles.macroTarget}> / {number(macro.target)} g</Text>
                                </Text>
                                <View style={styles.macroTrack}>
                                    <View style={[styles.macroFill, { width: `${ratio * 100}%`, backgroundColor: macro.color }]} />
                                </View>
                            </View>
                        );
                    })}
                </View>
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    section: {
        gap: 0,
    },
    card: {
        ...cardSurface(colors, isDarkMode),
        padding: CARD_PADDING,
        gap: 18,
    },
    tag: {
        height: 28,
        paddingHorizontal: 10,
        borderRadius: 14,
        justifyContent: 'center',
        backgroundColor: colors.surfaceLight,
        borderWidth: 1,
        borderColor: colors.line,
    },
    tagText: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    mealRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    frame: {
        width: MEAL_FRAME_SIZE,
        height: MEAL_FRAME_SIZE,
        borderRadius: MEAL_FRAME_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    doneFrame: {
        backgroundColor: colors.primarySoft,
    },
    mealText: {
        flex: 1,
        gap: 2,
    },
    label: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    mealName: {
        ...TEXT.meal,
        color: colors.text,
    },
    mealMeta: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    // The empty circle that ticks the meal off.
    check: {
        width: CHECK_SIZE,
        height: CHECK_SIZE,
        borderRadius: CHECK_SIZE / 2,
        borderWidth: CHECK_BORDER,
        borderColor: colors.primary,
    },
    emptyText: {
        ...TEXT.secondary,
        color: colors.textMuted,
        paddingVertical: 8,
    },
    divider: {
        height: 1.5,
        backgroundColor: colors.line,
    },
    calorieBlock: {
        gap: 10,
    },
    calorieRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        flexWrap: 'wrap',
        gap: 8,
    },
    calories: {
        ...TEXT.bigNumber,
        color: colors.text,
    },
    calorieTarget: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 16,
        color: colors.textSecondary,
    },
    status: {
        ...TEXT.link,
        marginLeft: 'auto',
        color: colors.primaryText,
    },
    statusOver: {
        color: colors.warning,
    },
    calorieTrack: {
        flexDirection: 'row',
        gap: 2,
        height: CALORIE_BAR_HEIGHT,
        borderRadius: CALORIE_BAR_HEIGHT / 2,
        overflow: 'hidden',
        backgroundColor: colors.track,
    },
    calorieFill: {
        height: '100%',
        borderRadius: CALORIE_BAR_HEIGHT / 2,
        backgroundColor: colors.primary,
    },
    calorieOver: {
        height: '100%',
        borderRadius: CALORIE_BAR_HEIGHT / 2,
        backgroundColor: colors.warning,
    },
    macroRow: {
        flexDirection: 'row',
        gap: 14,
    },
    macro: {
        flex: 1,
        gap: 6,
    },
    macroLabel: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    macroValue: {
        ...TEXT.link,
        color: colors.text,
    },
    macroTarget: {
        fontFamily: FONT_FAMILY.body700,
        color: colors.textMuted,
    },
    macroTrack: {
        height: MACRO_BAR_HEIGHT,
        borderRadius: MACRO_BAR_HEIGHT / 2,
        overflow: 'hidden',
        backgroundColor: colors.track,
    },
    macroFill: {
        height: '100%',
        borderRadius: MACRO_BAR_HEIGHT / 2,
    },
});

export default TodayCard;
