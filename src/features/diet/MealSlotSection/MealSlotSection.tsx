/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Animated, View, Text, StyleSheet, TouchableOpacity, Pressable } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { CARD_RADIUS, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import type { Ingredient, MealPlanEntry, MealSlot } from '@core/storage/types';
import type { MealPrepRole } from '@core/calculations';
import { useTranslations } from '@i18n/useTranslations';
import { TrashIcon } from '@shared/icons';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import PlannedMealRow from '@features/diet/PlannedMealRow';
import MealPrepNote from '@features/diet/MealPrepNote';
import strings from './MealSlotSection.i18n';
import { DRAG_LONG_PRESS_MS } from '@core/constants';

const DELETE_HIT_SLOP = { top: 12, bottom: 12, left: 12, right: 12 };

/** Props of {@link MealSlotSection}. */
export interface MealSlotSectionProps {
    /** The slot, for its meals' pictures. */
    slot: MealSlot;
    label: string;
    meals: MealPlanEntry[];
    /** Opens the dish picker for this slot. */
    onAddDish: () => void;
    /** Shown for snacks only: deletes the slot. */
    onDelete?: () => void;
    onToggleEaten: (meal: MealPlanEntry) => void;
    onEditServings: (meal: MealPlanEntry) => void;
    /** What each meal is in a meal prep (#241), by entry id; meals outside one are absent. */
    prepRoles?: ReadonlyMap<string, MealPrepRole>;
    /** All ingredients, for the amounts a meal prep cooks. */
    ingredients?: readonly Ingredient[];
    /** Marks a meal as cooked fresh, or takes it from the meal prep again. */
    onSetFreshlyCooked?: (meal: MealPlanEntry, freshlyCooked: boolean) => void;
    /** The dishes' pictures by dish id (#288); a dish without one is absent. */
    dishImages?: ReadonlyMap<number, string>;
    /** Whether this slot is the one being dragged to another place (#345). */
    pickedUp?: boolean;
    /** A long press on the heading picks the slot up; without it the slot stays where it is. */
    onLongPress?: () => void;
    /** The heading let go: ends a drag that never moved. */
    onPressOut?: () => void;
    /** The heading touched: ends a text selection, so a long press is not the browser's. */
    onPressIn?: () => void;
    onLayout?: (event: LayoutChangeEvent) => void;
    /** Moves the slot while one is dragged: under the finger, or aside to make room. */
    motion?: { transform: { translateY: Animated.Value }[]; zIndex: number };
}

/**
 * One meal slot of the day (#243): its name as a section heading with an "Add"
 * link (and, for a snack, a button deleting the slot), then one card holding
 * the meals planned in it, a line between two. An empty slot shows a card
 * that adds a dish when tapped. A snack is moved to another place in the day
 * by holding its heading and dragging it (#345).
 * @param props - Component props, see {@link MealSlotSectionProps}
 * @returns The rendered section
 */
const MealSlotSection = ({
    slot,
    label,
    meals,
    onAddDish,
    onDelete,
    onToggleEaten,
    onEditServings,
    prepRoles,
    ingredients = [],
    onSetFreshlyCooked,
    dishImages,
    pickedUp = false,
    onLongPress,
    onPressOut,
    onPressIn,
    onLayout,
    motion,
}: MealSlotSectionProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    return (
        <Animated.View style={[pickedUp ? styles.pickedUp : null, motion]} onLayout={onLayout} testID={`slot-${slot}`}>
            {/* Not `disabled` for a main meal: on web that would mark its Add link as disabled too (#357). */}
            <Pressable
                onLongPress={onLongPress}
                onPressOut={onPressOut}
                onPressIn={onPressIn}
                delayLongPress={DRAG_LONG_PRESS_MS}
                testID={`slot-heading-${slot}`}
            >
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
            </Pressable>

            {meals.length > 0 ? (
                <Card style={styles.card}>
                    {meals.map((meal, index) => {
                        const prepRole = prepRoles?.get(meal.entryId);
                        return (
                            <View key={meal.entryId}>
                                {index > 0 ? <View style={styles.divider} /> : null}
                                <PlannedMealRow
                                    meal={meal}
                                    slot={slot}
                                    image={meal.dishId === null ? null : dishImages?.get(meal.dishId) ?? null}
                                    onToggleEaten={() => onToggleEaten(meal)}
                                    onEditServings={() => onEditServings(meal)}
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
                    })}
                </Card>
            ) : (
                <Card compact onPress={onAddDish} accessibilityLabel={t('addDish')} style={styles.emptyCard}>
                    <Text style={styles.empty}>{t('noMealsAdded')}</Text>
                </Card>
            )}
        </Animated.View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Held: solid and lifted, so the slots it passes do not show through.
    pickedUp: {
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.primary,
        borderRadius: CARD_RADIUS,
        backgroundColor: colors.background,
        paddingHorizontal: 8,
        paddingBottom: 8,
        marginHorizontal: -8,
        shadowColor: colors.text,
        shadowOpacity: 0.35,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 8,
    },
    deleteButton: {
        padding: 4,
    },
    // The design's padding inside a slot's card, tighter than a section's.
    card: {
        paddingVertical: 14,
        paddingHorizontal: 16,
    },
    divider: {
        height: 1.5,
        marginVertical: 12,
        backgroundColor: colors.line,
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
