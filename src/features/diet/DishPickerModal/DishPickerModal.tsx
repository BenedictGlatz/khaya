/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, FlatList } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { Dish } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import { FoodIcon } from '@features/diet/DietIcons';
import { PlusIcon } from '@shared/icons';
import SheetHeader from '@shared/SheetHeader';
import Card from '@shared/Card';
import { TEXT } from '@theme/typography';
import { CARD_RADIUS, LIST_ITEM_GAP, LIST_ITEM_RADIUS, PAGE_PADDING, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import strings from './DishPickerModal.i18n';

// The tinted square behind a dish's icon.
const ICON_SIZE = 48;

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
                    <SheetHeader title={t('selectDishFor', { slot: slotLabel })} onClose={onClose} />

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
                            contentContainerStyle={styles.list}
                            renderItem={({ item: dish }) => (
                                <Card compact style={styles.item} onPress={() => onSelect(dish)} testID={`picker-dish-${dish.id}`}>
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
                                </Card>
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
        borderTopLeftRadius: CARD_RADIUS,
        borderTopRightRadius: CARD_RADIUS,
        maxHeight: '80%',
        paddingBottom: 40,
        backgroundColor: colors.background,
    },
    oneOffButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginHorizontal: PAGE_PADDING,
        marginBottom: 12,
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: LIST_ITEM_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        borderStyle: 'dashed',
        borderColor: colors.primary,
    },
    oneOffText: {
        ...TEXT.link,
        color: colors.primaryText,
    },
    list: {
        paddingHorizontal: PAGE_PADDING,
        gap: LIST_ITEM_GAP,
    },
    empty: {
        padding: 40,
        alignItems: 'center',
    },
    emptyText: {
        ...TEXT.secondary,
        textAlign: 'center',
        color: colors.textSecondary,
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    icon: {
        width: ICON_SIZE,
        height: ICON_SIZE,
        borderRadius: ICON_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primarySoft,
    },
    info: {
        flex: 1,
        marginLeft: 12,
    },
    name: {
        ...TEXT.listItem,
        marginBottom: 2,
        color: colors.text,
    },
    macros: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
});

export default DishPickerModal;
