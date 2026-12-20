/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import type { Ingredient } from '@core/storage/types';
import { matchesSearch } from '@core/utils/search';
import SheetHeader from '@shared/SheetHeader';
import SearchField from '@shared/SearchField';
import DishAvatar from '@shared/DishAvatar';
import { TEXT } from '@theme/typography';
import { CARD_RADIUS, PAGE_PADDING } from '@theme/surfaces';
import strings from './IngredientPicker.i18n';

// The sheet keeps one height while the search narrows the list, so it does not jump.
const SHEET_HEIGHT = '72%';
// How faint an ingredient the dish already has is drawn.
const ADDED_OPACITY = 0.45;
// The grip at the top, as on every other sheet.
const HANDLE_WIDTH = 44;
const HANDLE_HEIGHT = 5;

/** Props of {@link IngredientPicker}. */
export interface IngredientPickerProps {
    ingredients: Ingredient[];
    /** Ids of the ingredients the dish already has: shown faint, and cannot be picked again. */
    addedIds: ReadonlySet<number>;
    onPick: (ingredient: Ingredient) => void;
    onClose: () => void;
}

/**
 * The sheet to add an ingredient to a dish (#243): a search field over the
 * list, each ingredient with its first letter and its kcal per 100 g, those
 * the dish already has faint and marked. Drawn as an overlay inside the dish
 * form rather than as a nested Modal, which web does not support.
 * @param props - Component props, see {@link IngredientPickerProps}
 * @returns The overlay
 */
const IngredientPicker = ({ ingredients, addedIds, onPick, onClose }: IngredientPickerProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const [query, setQuery] = useState('');
    const shown = ingredients.filter(ingredient => matchesSearch(ingredient.name, query));

    return (
        <View style={styles.overlay}>
            <Pressable style={styles.backdrop} onPress={onClose} accessible={false} />
            <View style={styles.sheet} testID="ingredient-picker">
                <View style={styles.handle} />
                <SheetHeader title={t('title')} onClose={onClose} closeTestID="ingredient-picker-close" />
                {ingredients.length === 0 ? (
                    <Text style={styles.emptyText}>{t('empty')}</Text>
                ) : (
                    <>
                        <View style={styles.search}>
                            <SearchField value={query} onChangeText={setQuery} testID="ingredient-picker-search" />
                        </View>
                        <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
                            {shown.map((ingredient, index) => {
                                const added = addedIds.has(ingredient.id);
                                return (
                                    <Pressable
                                        key={ingredient.id}
                                        testID={`ingredient-picker-row-${ingredient.id}`}
                                        style={[styles.row, index > 0 && styles.rowDivider, added && styles.rowAdded]}
                                        onPress={() => onPick(ingredient)}
                                        disabled={added}
                                        accessibilityRole="button"
                                        accessibilityState={{ disabled: added }}
                                    >
                                        <DishAvatar name={ingredient.name} image={null} kind="snack" />
                                        <View style={styles.rowText}>
                                            <Text style={styles.name} numberOfLines={1}>{ingredient.name}</Text>
                                            <Text style={styles.detail}>{t('kcalPer100g', { kcal: ingredient.caloriesPer100g })}</Text>
                                        </View>
                                        {added ? <Text style={styles.addedLabel}>{t('added')}</Text> : null}
                                    </Pressable>
                                );
                            })}
                            {shown.length === 0 ? <Text style={styles.emptyText}>{t('noMatch')}</Text> : null}
                        </ScrollView>
                    </>
                )}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'flex-end',
        zIndex: 100,
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: colors.overlay,
    },
    sheet: {
        height: SHEET_HEIGHT,
        borderTopLeftRadius: CARD_RADIUS + 8,
        borderTopRightRadius: CARD_RADIUS + 8,
        backgroundColor: colors.surface,
        borderTopWidth: 1.5,
        borderColor: colors.edge,
        paddingBottom: 24,
    },
    handle: {
        alignSelf: 'center',
        width: HANDLE_WIDTH,
        height: HANDLE_HEIGHT,
        borderRadius: HANDLE_HEIGHT / 2,
        backgroundColor: colors.line,
        marginTop: 10,
    },
    // The search field brings its own room at the sides.
    search: {
        paddingBottom: 8,
    },
    list: {
        paddingHorizontal: PAGE_PADDING,
        paddingBottom: 16,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 12,
    },
    rowDivider: {
        borderTopWidth: 1,
        borderTopColor: colors.line,
    },
    rowAdded: {
        opacity: ADDED_OPACITY,
    },
    rowText: {
        flex: 1,
    },
    name: {
        ...TEXT.listItem,
        color: colors.text,
    },
    detail: {
        ...TEXT.label,
        color: colors.textSecondary,
        marginTop: 2,
    },
    addedLabel: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    emptyText: {
        ...TEXT.secondary,
        color: colors.textSecondary,
        textAlign: 'center',
        padding: 32,
    },
});

export default IngredientPicker;
