/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import type { MealPlanEntry } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import { CloseIcon } from '@shared/icons';
import Card from '@shared/Card';
import CheckCircle from '@shared/CheckCircle';
import i18n from '@i18n/i18n';
import { formatPortion } from '@features/diet/portionMath';
import strings from './PlannedMealRow.i18n';

const HIT_SLOP = { top: 10, bottom: 10, left: 10, right: 10 };
const PORTION_BADGE_HEIGHT = 28;

/** Props of {@link PlannedMealRow}. */
export interface PlannedMealRowProps {
    meal: MealPlanEntry;
    onToggleEaten: () => void;
    /** Opens the meal's dialog: portions and, for a dish, its ingredients for this meal only. */
    onEditServings: () => void;
    onRemove: () => void;
}

/**
 * One planned meal (#243): a check circle to mark it eaten, its name, calories
 * and protein (marked when it is a one-off or tuned), a portion badge, and a
 * remove button. Pressing the name or the badge opens the meal's dialog, where
 * the portions and the dish's ingredients can be changed for this meal alone.
 * @param props - Component props, see {@link PlannedMealRowProps}
 * @returns The rendered row
 */
const PlannedMealRow = ({ meal, onToggleEaten, onEditServings, onRemove }: PlannedMealRowProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const isEaten = meal.consumedAt !== null;
    const kind = meal.oneOff ? 'oneOff' : meal.tuning ? 'tuned' : null;

    return (
        <Card compact style={styles.row}>
            <CheckCircle checked={isEaten} onToggle={onToggleEaten} label={isEaten ? t('eaten') : t('notEaten')} />
            <TouchableOpacity style={styles.text} onPress={onEditServings} accessibilityRole="button" accessibilityLabel={t('adjust')} testID="planned-meal-open">
                <Text style={[styles.name, isEaten ? styles.nameEaten : null]} numberOfLines={2}>{meal.dishName}</Text>
                <Text style={styles.details}>
                    {t('kcalProtein', { calories: Math.round(meal.calories), protein: Math.round(meal.protein) })}
                    {/* A meal without a dish, or a dish changed for this meal only (ADR 0019). */}
                    {kind ? <Text style={styles.kind} testID={`meal-${kind}`}>{`  ${t(kind)}`}</Text> : null}
                </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onEditServings} hitSlop={{ ...HIT_SLOP, left: 6, right: 6 }} accessibilityLabel={t('portions')}>
                <View style={styles.portionBadge}>
                    <Text style={styles.portionText} testID="portion-badge">{formatPortion(meal.servingsEaten, i18n.language)}x</Text>
                </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.removeButton} onPress={onRemove} hitSlop={HIT_SLOP} accessibilityLabel={t('remove')}>
                <CloseIcon color={colors.textMuted} size={20} />
            </TouchableOpacity>
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    text: {
        flex: 1,
        gap: 2,
    },
    name: {
        ...TEXT.listItem,
        color: colors.text,
    },
    nameEaten: {
        color: colors.textMuted,
    },
    details: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    kind: {
        fontFamily: FONT_FAMILY.body800,
        color: colors.primaryText,
    },
    portionBadge: {
        height: PORTION_BADGE_HEIGHT,
        minWidth: 40,
        paddingHorizontal: 10,
        borderRadius: PORTION_BADGE_HEIGHT / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surfaceLight,
        borderWidth: 1,
        borderColor: colors.line,
    },
    portionText: {
        ...TEXT.label,
        fontFamily: FONT_FAMILY.body800,
        color: colors.textSecondary,
    },
    removeButton: {
        padding: 4,
    },
});

export default PlannedMealRow;
