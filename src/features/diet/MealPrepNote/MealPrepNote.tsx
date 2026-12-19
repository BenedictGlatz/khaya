/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import type { MealPrepRole } from '@core/calculations';
import type { Ingredient } from '@core/storage/types';
import { WEEKDAY_KEYS, fromLocalISODate } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import i18n from '@i18n/i18n';
import { formatPortion } from '@features/diet/portionMath';
import strings from './MealPrepNote.i18n';

const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };

/** Props of {@link MealPrepNote}. */
export interface MealPrepNoteProps {
    /** What the meal is in a meal prep. */
    role: MealPrepRole;
    /** All ingredients, for the names of the amounts to cook. */
    ingredients: readonly Ingredient[];
    /** Marks the meal as cooked on its own day, or takes it from the prep again. */
    onSetFreshlyCooked: (freshlyCooked: boolean) => void;
}

/**
 * A line under a planned meal that belongs to a meal prep (#241). On the
 * cooking day it says how many portions to cook for which days and, when
 * tapped, the grams of each ingredient; on the days after, which day it was
 * cooked, with a way to cook it fresh instead; on a meal cooked fresh, a way
 * back to the prep.
 * @param props - Component props, see {@link MealPrepNoteProps}
 * @returns The rendered note
 */
const MealPrepNote = ({ role, ingredients, onSetFreshlyCooked }: MealPrepNoteProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [showAmounts, setShowAmounts] = useState(false);

    const weekday = (date: string): string => t(`common:weekday_${WEEKDAY_KEYS[fromLocalISODate(date).getDay()] ?? 'sun'}`);

    // The action at the end of the line: cook fresh, or take from the prep again.
    const action = (label: string, freshlyCooked: boolean, testID: string): ReactElement => (
        <TouchableOpacity onPress={() => onSetFreshlyCooked(freshlyCooked)} hitSlop={HIT_SLOP} accessibilityRole="button" testID={testID}>
            <Text style={styles.action}>{label}</Text>
        </TouchableOpacity>
    );

    if (role.kind === 'prepped') {
        return (
            <View style={styles.note} testID="meal-prep-prepped">
                <Text style={styles.text}>{t('prepped', { day: weekday(role.prep.cookDate) })}</Text>
                {action(t('cookFresh'), true, 'meal-prep-cook-fresh')}
            </View>
        );
    }
    if (role.kind === 'fresh') {
        return (
            <View style={styles.note} testID="meal-prep-fresh">
                <Text style={styles.text}>{t('fresh')}</Text>
                {action(t('takeFromPrep', { day: weekday(role.previousDate) }), false, 'meal-prep-take-from-prep')}
            </View>
        );
    }

    const { prep } = role;
    const first = prep.dates[0] ?? prep.cookDate;
    const last = prep.dates[prep.dates.length - 1] ?? prep.cookDate;
    const names = new Map(ingredients.map(ingredient => [ingredient.id, ingredient.name]));
    const cookText = t('cook', { portions: formatPortion(prep.portions, i18n.language), days: `${weekday(first)}–${weekday(last)}` });

    return (
        <View testID="meal-prep-cook">
            <View style={styles.note}>
                <TouchableOpacity
                    style={styles.cookButton}
                    onPress={() => setShowAmounts(shown => !shown)}
                    accessibilityRole="button"
                    accessibilityLabel={`${cookText}. ${showAmounts ? t('hideAmounts') : t('showAmounts')}`}
                    testID="meal-prep-toggle"
                >
                    <Text style={[styles.text, styles.cookText]}>{cookText}</Text>
                    <Text style={styles.chevron}>{showAmounts ? '▴' : '▾'}</Text>
                </TouchableOpacity>
                {role.previousDate ? action(t('takeFromPrep', { day: weekday(role.previousDate) }), false, 'meal-prep-take-from-prep') : null}
            </View>
            {showAmounts ? (
                <View style={styles.amounts} testID="meal-prep-amounts">
                    {prep.lines.map(line => (
                        <View key={line.ingredientId} style={styles.amountRow}>
                            <Text style={styles.amountName}>{names.get(line.ingredientId) ?? '–'}</Text>
                            <Text style={styles.amountGrams}>{t('grams', { grams: Math.round(line.grams) })}</Text>
                        </View>
                    ))}
                </View>
            ) : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    note: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginTop: 8,
        paddingHorizontal: 14,
    },
    cookButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    text: {
        ...TEXT.label,
        flexShrink: 1,
        color: colors.textSecondary,
    },
    cookText: {
        fontFamily: FONT_FAMILY.body800,
        color: colors.primaryText,
    },
    chevron: {
        ...TEXT.label,
        color: colors.primaryText,
    },
    action: {
        ...TEXT.label,
        fontFamily: FONT_FAMILY.body800,
        color: colors.primaryText,
    },
    amounts: {
        marginTop: 8,
        marginHorizontal: 14,
        padding: 12,
        borderRadius: 16,
        backgroundColor: colors.surfaceLight,
        borderWidth: 1,
        borderColor: colors.line,
    },
    amountRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 2,
    },
    amountName: {
        ...TEXT.secondary,
        color: colors.text,
    },
    amountGrams: {
        ...TEXT.secondary,
        fontFamily: FONT_FAMILY.body800,
        color: colors.text,
    },
});

export default MealPrepNote;
