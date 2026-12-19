/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { LIST_ITEM_GAP } from '@theme/surfaces';
import type { Ingredient, MealPlanEntry } from '@core/storage/types';
import type { MealPrepRole } from '@core/calculations';
import { useTranslations } from '@i18n/useTranslations';
import { TrashIcon } from '@shared/icons';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import PlannedMealRow from '@features/diet/PlannedMealRow';
import MealPrepNote from '@features/diet/MealPrepNote';
import strings from './MealSlotSection.i18n';

const DELETE_HIT_SLOP = { top: 12, bottom: 12, left: 12, right: 12 };

/** Props of {@link MealSlotSection}. */
export interface MealSlotSectionProps {
    label: string;
    meals: MealPlanEntry[];
    /** Opens the dish picker for this slot. */
    onAddDish: () => void;
    /** Shown for snacks only: deletes the slot. */
    onDelete?: () => void;
    onToggleEaten: (meal: MealPlanEntry) => void;
    onEditServings: (meal: MealPlanEntry) => void;
    onRemoveMeal: (meal: MealPlanEntry) => void;
    /** What each meal is in a meal prep (#241), by entry id; meals outside one are absent. */
    prepRoles?: ReadonlyMap<string, MealPrepRole>;
    /** All ingredients, for the amounts a meal prep cooks. */
    ingredients?: readonly Ingredient[];
    /** Marks a meal as cooked fresh, or takes it from the meal prep again. */
    onSetFreshlyCooked?: (meal: MealPlanEntry, freshlyCooked: boolean) => void;
}

/**
 * One meal slot of the day (#243): its name as a section heading with an "Add"
 * link (and, for a snack, a button deleting the slot), then the meals planned
 * in it. An empty slot shows a card that adds a dish when tapped.
 * @param props - Component props, see {@link MealSlotSectionProps}
 * @returns The rendered section
 */
const MealSlotSection = ({
    label,
    meals,
    onAddDish,
    onDelete,
    onToggleEaten,
    onEditServings,
    onRemoveMeal,
    prepRoles,
    ingredients = [],
    onSetFreshlyCooked,
}: MealSlotSectionProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    return (
        <View>
            <SectionHeader title={label} actionLabel={t('add')} onAction={onAddDish} actionTestID="slot-add-dish">
                {onDelete ? (
                    <TouchableOpacity
                        onPress={onDelete}
                        style={styles.deleteButton}
                        hitSlop={DELETE_HIT_SLOP}
                        accessibilityRole="button"
                        accessibilityLabel={t('deleteSnack')}
                    >
                        <TrashIcon color={colors.textMuted} size={20} />
                    </TouchableOpacity>
                ) : null}
            </SectionHeader>

            <View style={styles.list}>
                {meals.length > 0 ? (
                    meals.map(meal => {
                        const prepRole = prepRoles?.get(meal.entryId);
                        return (
                            <View key={meal.entryId}>
                                <PlannedMealRow
                                    meal={meal}
                                    onToggleEaten={() => onToggleEaten(meal)}
                                    onEditServings={() => onEditServings(meal)}
                                    onRemove={() => onRemoveMeal(meal)}
                                />
                                {prepRole && onSetFreshlyCooked ? (
                                    <MealPrepNote
                                        role={prepRole}
                                        ingredients={ingredients}
                                        onSetFreshlyCooked={freshlyCooked => onSetFreshlyCooked(meal, freshlyCooked)}
                                    />
                                ) : null}
                            </View>
                        );
                    })
                ) : (
                    <Card compact onPress={onAddDish} accessibilityLabel={t('addDish')} style={styles.emptyCard}>
                        <Text style={styles.empty}>{t('noMealsAdded')}</Text>
                    </Card>
                )}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    deleteButton: {
        padding: 4,
    },
    list: {
        gap: LIST_ITEM_GAP,
    },
    emptyCard: {
        borderStyle: 'dashed',
    },
    empty: {
        ...TEXT.secondary,
        color: colors.textMuted,
    },
});

export default MealSlotSection;
