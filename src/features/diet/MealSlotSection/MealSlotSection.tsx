/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { MealPlanEntry } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import { PlusIcon, TrashIcon } from '@shared/icons';
import PlannedMealRow from '@features/diet/PlannedMealRow';
import strings from './MealSlotSection.i18n';

// Alpha suffix for the tinted add button.
const ADD_BUTTON_TINT_ALPHA = '20';

/** Props of {@link MealSlotSection}. */
export interface MealSlotSectionProps {
    label: string;
    /** The slot's color, for the meals' checkboxes. */
    color: string;
    meals: MealPlanEntry[];
    /** Opens the dish picker for this slot. */
    onAddDish: () => void;
    /** Shown for snacks only: deletes the slot. */
    onDelete?: () => void;
    onToggleEaten: (meal: MealPlanEntry) => void;
    onEditServings: (meal: MealPlanEntry) => void;
    onRemoveMeal: (meal: MealPlanEntry) => void;
}

/**
 * One meal slot of the day: its name, a button to add a dish (and, for a
 * snack, one to delete the slot), then the meals planned in it.
 * @param props - Component props, see {@link MealSlotSectionProps}
 * @returns The rendered section
 */
const MealSlotSection = ({
    label,
    color,
    meals,
    onAddDish,
    onDelete,
    onToggleEaten,
    onEditServings,
    onRemoveMeal,
}: MealSlotSectionProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    return (
        <View style={styles.section}>
            <View style={styles.header}>
                <Text style={styles.label}>{label}</Text>
                <View style={styles.actions}>
                    {onDelete ? (
                        <TouchableOpacity
                            onPress={onDelete}
                            style={styles.deleteButton}
                            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                            accessibilityRole="button"
                            accessibilityLabel={t('deleteSnack')}
                        >
                            <TrashIcon color={colors.textSecondary} size={22} />
                        </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity
                        style={styles.addButton}
                        onPress={onAddDish}
                        activeOpacity={0.7}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        accessibilityRole="button"
                        accessibilityLabel={t('addDish')}
                        testID="slot-add-dish"
                    >
                        <PlusIcon color={colors.primary} strokeWidth={3} />
                    </TouchableOpacity>
                </View>
            </View>

            {meals.length > 0 ? (
                meals.map(meal => (
                    <PlannedMealRow
                        key={meal.entryId}
                        meal={meal}
                        color={color}
                        onToggleEaten={() => onToggleEaten(meal)}
                        onEditServings={() => onEditServings(meal)}
                        onRemove={() => onRemoveMeal(meal)}
                    />
                ))
            ) : (
                <Text style={styles.empty}>{t('noMealsAdded')}</Text>
            )}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    section: {
        marginBottom: 16,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    label: {
        fontSize: 14,
        fontWeight: '700',
        letterSpacing: 1,
        color: colors.textSecondary,
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    deleteButton: {
        padding: 12,
        marginRight: 4,
    },
    addButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary + ADD_BUTTON_TINT_ALPHA,
    },
    empty: {
        fontSize: 13,
        fontStyle: 'italic',
        paddingVertical: 8,
        color: colors.textMuted,
    },
});

export default MealSlotSection;
