import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable, ScrollView } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import type { Ingredient } from '@core/storage/types';
import { CloseIcon } from '@shared/icons';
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
                <View style={styles.pickerHeader}>
                    <Text style={[styles.pickerTitle, { color: colors.text }]}>{t('title')}</Text>
                    <TouchableOpacity onPress={onClose}>
                        <CloseIcon color={colors.text} />
                    </TouchableOpacity>
                </View>
                {ingredients.length === 0 ? (
                    <Text style={[styles.emptyPickerText, { color: colors.textSecondary }]}>{t('empty')}</Text>
                ) : (
                    <ScrollView contentContainerStyle={styles.pickerList}>
                        {ingredients.map(ingredient => (
                            <Pressable
                                key={ingredient.id}
                                style={[styles.pickerItem, { backgroundColor: colors.surface }]}
                                onPress={() => onPick(ingredient)}
                            >
                                <Text style={[styles.pickerItemText, { color: colors.text }]}>{ingredient.name}</Text>
                                <Text style={[styles.pickerItemDetail, { color: colors.textSecondary }]}>
                                    {t('kcalPer100g', { kcal: ingredient.caloriesPer100g })}
                                </Text>
                            </Pressable>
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
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingBottom: 32,
    },
    pickerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)',
    },
    pickerTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    pickerList: {
        padding: 16,
    },
    pickerItem: {
        padding: 16,
        borderRadius: 8,
        marginBottom: 8,
    },
    pickerItemText: {
        fontSize: 16,
        fontWeight: '500',
    },
    pickerItemDetail: {
        fontSize: 13,
        marginTop: 2,
    },
    emptyPickerText: {
        textAlign: 'center',
        padding: 32,
        fontStyle: 'italic',
    },
});

export default IngredientPicker;
