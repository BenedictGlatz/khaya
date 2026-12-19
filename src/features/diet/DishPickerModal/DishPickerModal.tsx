/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, FlatList } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { Dish } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import { FoodIcon } from '@features/diet/DietIcons';
import { CloseIcon, PlusIcon } from '@shared/icons';
import strings from './DishPickerModal.i18n';

// Alpha suffix for the tinted square behind a dish's icon.
const ICON_TINT_ALPHA = '30';

/** Props of {@link DishPickerModal}. */
export interface DishPickerModalProps {
    visible: boolean;
    /** The slot's name, shown in the title. */
    slotLabel: string;
    dishes: Dish[];
    onSelect: (dish: Dish) => void;
    /** Opens the form for a meal without a dish. */
    onOneOff: () => void;
    onClose: () => void;
}

/**
 * A sheet listing every dish with its calories and macros; tapping one adds it
 * to the slot. A button above the list plans a one-off meal instead.
 * @param props - Component props, see {@link DishPickerModalProps}
 * @returns The rendered sheet
 */
const DishPickerModal = ({ visible, slotLabel, dishes, onSelect, onOneOff, onClose }: DishPickerModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    return (
        <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
            <View style={styles.overlay}>
                <View style={styles.sheet} testID="dish-picker">
                    <View style={styles.header}>
                        <Text style={styles.title}>{t('selectDishFor', { slot: slotLabel })}</Text>
                        <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common:close')}>
                            <CloseIcon color={colors.text} />
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity style={styles.oneOffButton} onPress={onOneOff} accessibilityRole="button" testID="picker-one-off">
                        <PlusIcon color={colors.primaryText} size={18} />
                        <Text style={styles.oneOffText}>{t('oneOff')}</Text>
                    </TouchableOpacity>

                    {dishes.length === 0 ? (
                        <View style={styles.empty}>
                            <Text style={styles.emptyText}>{t('noDishesAvailable')}</Text>
                        </View>
                    ) : (
                        <FlatList
                            data={dishes}
                            keyExtractor={dish => String(dish.id)}
                            showsVerticalScrollIndicator={false}
                            renderItem={({ item: dish }) => (
                                <TouchableOpacity style={styles.item} onPress={() => onSelect(dish)} accessibilityRole="button" testID={`picker-dish-${dish.id}`}>
                                    <View style={styles.icon}>
                                        <FoodIcon color={colors.primaryText} />
                                    </View>
                                    <View style={styles.info}>
                                        <Text style={styles.name}>{dish.name}</Text>
                                        <Text style={styles.macros}>
                                            {t('macros', {
                                                calories: Math.round(dish.totalCalories),
                                                protein: Math.round(dish.totalProtein),
                                                carbs: Math.round(dish.totalCarbs),
                                                fat: Math.round(dish.totalFat),
                                            })}
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            )}
                        />
                    )}
                </View>
            </View>
        </Modal>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: colors.overlay,
    },
    sheet: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: '80%',
        paddingBottom: 40,
        backgroundColor: colors.background,
    },
    oneOffButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginHorizontal: 20,
        marginTop: 12,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: colors.primary,
    },
    oneOffText: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.primaryText,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: colors.surfaceLight,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.text,
    },
    empty: {
        padding: 40,
        alignItems: 'center',
    },
    emptyText: {
        textAlign: 'center',
        fontStyle: 'italic',
        lineHeight: 22,
        color: colors.textSecondary,
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.surfaceLight,
    },
    icon: {
        width: 56,
        height: 56,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary + ICON_TINT_ALPHA,
    },
    info: {
        flex: 1,
        marginLeft: 12,
    },
    name: {
        fontSize: 16,
        fontWeight: '500',
        marginBottom: 4,
        color: colors.text,
    },
    macros: {
        fontSize: 13,
        color: colors.textSecondary,
    },
});

export default DishPickerModal;
