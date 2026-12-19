/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { Dish } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import { FoodIcon } from '@features/diet/DietIcons';
import { CloseIcon, TrashIcon } from '@shared/icons';
import strings from '@features/diet/CreatePresetPage/CreatePresetPage.i18n';
import { FONT_FAMILY } from '@theme/typography';

// Alpha suffixes for the tinted buttons and the picker's border.
const BUTTON_TINT_ALPHA = '20';
const PICKER_BORDER_ALPHA = '30';

/** Props of {@link DraftSlotSection}. */
export interface DraftSlotSectionProps {
    /** The slot's name as shown, e.g. "Breakfast" or "Snack 2". */
    label: string;
    /** The dishes put into this slot so far, by id. */
    dishIds: number[];
    /** Every dish there is, to name the chosen ones and to pick from. */
    dishes: Dish[];
    /** Whether the slot is a snack, which can be deleted. */
    isSnack: boolean;
    /** Whether this slot's dish list is unfolded. */
    isPicking: boolean;
    onTogglePicker: () => void;
    onPickDish: (dishId: number) => void;
    /** Called with the dish's position within the slot. */
    onRemoveDish: (position: number) => void;
    onDeleteSnack: () => void;
}

/**
 * One slot of a preset being built: its dishes, and a list to add more from.
 * @param props - Component props, see {@link DraftSlotSectionProps}
 * @returns The rendered slot
 */
const DraftSlotSection = ({
    label,
    dishIds,
    dishes,
    isSnack,
    isPicking,
    onTogglePicker,
    onPickDish,
    onRemoveDish,
    onDeleteSnack,
}: DraftSlotSectionProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    const dishName = (dishId: number): string => dishes.find(dish => dish.id === dishId)?.name ?? t('unknownDish');

    return (
        <View style={styles.slot}>
            <View style={styles.header}>
                <Text style={styles.label}>{label.toUpperCase()}</Text>
                <View style={styles.headerButtons}>
                    {isSnack && (
                        <TouchableOpacity
                            style={[styles.headerButton, styles.deleteButton]}
                            onPress={onDeleteSnack}
                            accessibilityRole="button"
                            accessibilityLabel={t('deleteSnack')}
                        >
                            <TrashIcon color={colors.error} size={22} />
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity style={[styles.headerButton, styles.addButton]} onPress={onTogglePicker} accessibilityRole="button">
                        <Text style={styles.addText}>{t('addButton')}</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {dishIds.map((dishId, position) => (
                <View key={`${dishId}-${position}`} style={styles.dish}>
                    <FoodIcon color={colors.primaryText} size={20} />
                    <Text style={styles.dishName} numberOfLines={1}>{dishName(dishId)}</Text>
                    <TouchableOpacity
                        onPress={() => onRemoveDish(position)}
                        style={styles.removeButton}
                        accessibilityRole="button"
                        accessibilityLabel={t('common:delete')}
                    >
                        <CloseIcon color={colors.textMuted} />
                    </TouchableOpacity>
                </View>
            ))}
            {dishIds.length === 0 && <Text style={styles.empty}>{t('noDishes')}</Text>}

            {isPicking && (
                <View style={styles.picker}>
                    {dishes.length === 0 ? (
                        <Text style={styles.empty}>{t('noDishesAvailable')}</Text>
                    ) : (
                        dishes.map(dish => (
                            <TouchableOpacity key={dish.id} style={styles.pickerRow} onPress={() => onPickDish(dish.id)} accessibilityRole="button">
                                <FoodIcon color={colors.primaryText} size={20} />
                                <View style={styles.pickerText}>
                                    <Text style={styles.pickerName}>{dish.name}</Text>
                                    <Text style={styles.pickerMeta}>{t('kcal', { calories: Math.round(dish.totalCalories) })}</Text>
                                </View>
                            </TouchableOpacity>
                        ))
                    )}
                </View>
            )}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    slot: {
        marginBottom: 14,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    label: {
        fontSize: 12,
        fontFamily: FONT_FAMILY.body800,
        letterSpacing: 0.5,
        color: colors.textSecondary,
    },
    headerButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    headerButton: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    deleteButton: {
        backgroundColor: colors.error + BUTTON_TINT_ALPHA,
    },
    addButton: {
        backgroundColor: colors.primary + BUTTON_TINT_ALPHA,
    },
    addText: {
        fontSize: 12,
        fontFamily: FONT_FAMILY.body700,
        color: colors.primaryText,
    },
    dish: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderRadius: 10,
        marginBottom: 4,
        gap: 8,
        backgroundColor: colors.surface,
    },
    dishName: {
        flex: 1,
        fontSize: 14,
        fontFamily: FONT_FAMILY.body600,
        color: colors.text,
    },
    removeButton: {
        padding: 4,
    },
    empty: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 12,
        fontStyle: 'italic',
        paddingVertical: 6,
        color: colors.textMuted,
    },
    picker: {
        borderWidth: 1,
        borderRadius: 12,
        marginTop: 6,
        maxHeight: 180,
        overflow: 'hidden',
        backgroundColor: colors.surface,
        borderColor: colors.primary + PICKER_BORDER_ALPHA,
    },
    pickerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderBottomWidth: 1,
        borderBottomColor: colors.background,
    },
    pickerText: {
        flex: 1,
        marginLeft: 8,
    },
    pickerName: {
        fontSize: 14,
        fontFamily: FONT_FAMILY.body600,
        color: colors.text,
    },
    pickerMeta: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 12,
        color: colors.textSecondary,
    },
});

export default DraftSlotSection;
