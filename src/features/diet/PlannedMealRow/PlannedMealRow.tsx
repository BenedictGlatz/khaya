/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { MealPlanEntry } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import { CheckIcon, CloseIcon } from '@shared/icons';
import i18n from '@i18n/i18n';
import { formatPortion } from '@features/diet/portionMath';
import strings from './PlannedMealRow.i18n';
import HapticSwitch from '@shared/HapticSwitch';

const HIT_SLOP = { top: 10, bottom: 10, left: 10, right: 10 };

/** Props of {@link PlannedMealRow}. */
export interface PlannedMealRowProps {
    meal: MealPlanEntry;
    /** The slot's color, for the checkbox. */
    color: string;
    onToggleEaten: () => void;
    /** Opens the meal's dialog: portions and, for a dish, its ingredients for this meal only. */
    onEditServings: () => void;
    onRemove: () => void;
}

/**
 * One planned meal: a checkbox to mark it eaten, its name, calories and
 * protein (marked when it is a one-off or tuned), a portion badge, and a remove
 * button. Pressing the name or the badge opens the meal's dialog, where the
 * portions and the dish's ingredients can be changed for this meal alone.
 * @param props - Component props, see {@link PlannedMealRowProps}
 * @returns The rendered row
 */
const PlannedMealRow = ({ meal, color, onToggleEaten, onEditServings, onRemove }: PlannedMealRowProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const isEaten = meal.consumedAt !== null;
    const kind = meal.oneOff ? 'oneOff' : meal.tuning ? 'tuned' : null;

    return (
        <View style={styles.row}>
            <View>
                <TouchableOpacity
                    onPress={onToggleEaten}
                    hitSlop={HIT_SLOP}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isEaten }}
                    accessibilityLabel={isEaten ? t('eaten') : t('notEaten')}
                >
                    <View style={[styles.checkbox, { borderColor: color }, isEaten ? { backgroundColor: color } : null]}>
                        {isEaten ? <CheckIcon color={colors.background} size={14} strokeWidth={3} /> : null}
                    </View>
                </TouchableOpacity>
                {/* Web only: a real switch under the finger, for the iPhone's haptic tick */}
                <HapticSwitch checked={isEaten} onToggle={onToggleEaten} label={isEaten ? t('eaten') : t('notEaten')} />
            </View>
            <TouchableOpacity style={styles.text} onPress={onEditServings} accessibilityRole="button" accessibilityLabel={t('adjust')} testID="planned-meal-open">
                <Text style={[styles.name, isEaten ? styles.nameEaten : null]}>{meal.dishName}</Text>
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
                <CloseIcon color={colors.textMuted} />
            </TouchableOpacity>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 16,
        padding: 12,
        marginBottom: 8,
        backgroundColor: colors.surface,
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 7,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    text: {
        flex: 1,
        marginLeft: 12,
    },
    name: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
        color: colors.text,
    },
    nameEaten: {
        color: colors.textMuted,
    },
    details: {
        fontSize: 13,
        color: colors.textSecondary,
    },
    kind: {
        fontWeight: '600',
        color: colors.primaryText,
    },
    portionBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        minWidth: 34,
        alignItems: 'center',
        backgroundColor: colors.surfaceLight,
    },
    portionText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    removeButton: {
        padding: 16,
        marginLeft: 8,
    },
});

export default PlannedMealRow;
