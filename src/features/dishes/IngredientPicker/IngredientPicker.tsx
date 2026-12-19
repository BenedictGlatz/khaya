import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import type { Ingredient } from '@core/storage/types';
import SheetHeader from '@shared/SheetHeader';
import Card from '@shared/Card';
import { TEXT } from '@theme/typography';
import { CARD_RADIUS, LIST_ITEM_GAP, PAGE_PADDING } from '@theme/surfaces';
import strings from './IngredientPicker.i18n';

/** Props of {@link IngredientPicker}. */
export interface IngredientPickerProps {
    ingredients: Ingredient[];
    onPick: (ingredient: Ingredient) => void;
    onClose: () => void;
}

/**
 * A sheet listing every ingredient to add one to a dish. Drawn as an overlay
 * inside the dish form rather than as a nested Modal, which web does not support.
 * @param props - Component props, see {@link IngredientPickerProps}
 * @returns The overlay
 */
const IngredientPicker = ({ ingredients, onPick, onClose }: IngredientPickerProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);

    return (
        <View style={styles.pickerOverlay}>
            <Pressable style={styles.pickerBackdrop} onPress={onClose} />
            <View style={[styles.pickerContainer, { backgroundColor: colors.background }]}>
                <SheetHeader title={t('title')} onClose={onClose} />
                {ingredients.length === 0 ? (
                    <Text style={[styles.emptyPickerText, { color: colors.textSecondary }]}>{t('empty')}</Text>
                ) : (
                    <ScrollView contentContainerStyle={styles.pickerList}>
                        {ingredients.map(ingredient => (
                            <Card compact key={ingredient.id} onPress={() => onPick(ingredient)}>
                                <Text style={[styles.pickerItemText, { color: colors.text }]}>{ingredient.name}</Text>
                                <Text style={[styles.pickerItemDetail, { color: colors.textSecondary }]}>
                                    {t('kcalPer100g', { kcal: ingredient.caloriesPer100g })}
                                </Text>
                            </Card>
                        ))}
                    </ScrollView>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    pickerOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'flex-end',
        zIndex: 100,
    },
    pickerBackdrop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    pickerContainer: {
        maxHeight: '70%',
        borderTopLeftRadius: CARD_RADIUS,
        borderTopRightRadius: CARD_RADIUS,
        paddingBottom: 32,
    },
    pickerList: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 4,
        gap: LIST_ITEM_GAP,
    },
    pickerItemText: {
        ...TEXT.link,
    },
    pickerItemDetail: {
        ...TEXT.label,
        marginTop: 2,
    },
    emptyPickerText: {
        ...TEXT.secondary,
        textAlign: 'center',
        padding: 32,
    },
});

export default IngredientPicker;
