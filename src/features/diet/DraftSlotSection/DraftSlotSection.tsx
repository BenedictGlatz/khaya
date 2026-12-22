/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { LIST_ITEM_GAP, LIST_ITEM_RADIUS, MIN_TOUCH_TARGET, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import type { Dish, MealSlot } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import { CloseIcon, TrashIcon } from '@shared/icons';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import DishAvatar from '@shared/DishAvatar';
import { mealArtKindOf } from '@shared/MealArt';
import strings from '@features/diet/CreatePresetPage/CreatePresetPage.i18n';

/** Props of {@link DraftSlotSection}. */
export interface DraftSlotSectionProps {
    /** The slot's name as shown, e.g. "Breakfast" or "Snack 2". */
    label: string;
    /** The slot itself, for its testIDs and its dishes' pictures. */
    slot: MealSlot;
    /** The dishes put into this slot so far, by id. */
    dishIds: number[];
    /** Every dish there is, to name the chosen ones. */
    dishes: Dish[];
    /** Whether the slot is a snack, which can be deleted. */
    isSnack: boolean;
    /** Opens the dish picker for this slot. */
    onAdd: () => void;
    /** Called with the dish's position within the slot. */
    onRemoveDish: (position: number) => void;
    onDeleteSnack: () => void;
}

/**
 * One slot of a preset being built (#243): its name with an "Add" link, then
 * each chosen dish as a row with its picture, the calories of the one portion
 * a preset plans, and a cross; a dashed
 * box when there is none yet.
 * @param props - Component props, see {@link DraftSlotSectionProps}
 * @returns The rendered slot
 */
const DraftSlotSection = ({ label, slot, dishIds, dishes, isSnack, onAdd, onRemoveDish, onDeleteSnack }: DraftSlotSectionProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    return (
        <View style={styles.slot}>
            <SectionHeader title={label} actionLabel={t('addButton')} onAction={onAdd} actionTestID={`draft-add-${slot}`}>
                {isSnack && (
                    <TouchableOpacity
                        style={styles.deleteSnack}
                        onPress={onDeleteSnack}
                        accessibilityRole="button"
                        accessibilityLabel={t('deleteSnack')}
                    >
                        <TrashIcon color={colors.errorText} size={20} />
                    </TouchableOpacity>
                )}
            </SectionHeader>

            {dishIds.map((dishId, position) => {
                const dish = dishes.find(candidate => candidate.id === dishId);
                const name = dish?.name ?? t('unknownDish');
                return (
                    <Card key={`${dishId}-${position}`} compact style={styles.dish} testID={`draft-dish-${slot}-${position}`}>
                        <DishAvatar name={name} image={dish?.image} kind={mealArtKindOf(slot)} />
                        <View style={styles.dishText}>
                            <Text style={styles.dishName} numberOfLines={2}>{name}</Text>
                            {dish ? <Text style={styles.dishCalories}>{t('kcal', { calories: Math.round(dish.totalCalories / Math.max(1, dish.servings)) })}</Text> : null}
                        </View>
                        <TouchableOpacity
                            style={styles.remove}
                            onPress={() => onRemoveDish(position)}
                            accessibilityRole="button"
                            accessibilityLabel={t('removeDish', { name })}
                            testID={`draft-remove-${slot}-${position}`}
                        >
                            <CloseIcon color={colors.textSecondary} size={22} />
                        </TouchableOpacity>
                    </Card>
                );
            })}
            {dishIds.length === 0 && (
                <View style={styles.empty}>
                    <Text style={styles.emptyText}>{t('noDishes')}</Text>
                </View>
            )}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    slot: {
        gap: LIST_ITEM_GAP,
    },
    deleteSnack: {
        width: MIN_TOUCH_TARGET,
        height: MIN_TOUCH_TARGET,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dish: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    dishText: {
        flex: 1,
    },
    dishName: {
        ...TEXT.listItem,
        color: colors.text,
    },
    dishCalories: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    remove: {
        width: MIN_TOUCH_TARGET,
        height: MIN_TOUCH_TARGET,
        alignItems: 'center',
        justifyContent: 'center',
    },
    // A dashed box where the dishes will go, as in the design.
    empty: {
        borderWidth: SMALL_EDGE_WIDTH,
        borderStyle: 'dashed',
        borderColor: colors.edge,
        borderRadius: LIST_ITEM_RADIUS,
        paddingVertical: 24,
        alignItems: 'center',
    },
    emptyText: {
        ...TEXT.label,
        color: colors.textMuted,
    },
});

export default DraftSlotSection;
