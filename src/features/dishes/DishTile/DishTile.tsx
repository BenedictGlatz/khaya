/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import type { Dish } from '@core/storage/types';
import SelectableRow from '@shared/SelectableRow';
import MealArt from '@shared/MealArt';
import DishImage, { hasDishImage } from '@shared/DishImage';
import MacroShareBar from '@shared/MacroShareBar';
import type { DishGroupKey } from '../dishGroups';
import strings from './DishTile.i18n';

// Sizes from the design: the round frame of the picture, and the picture in it.
const ART_CIRCLE = 64;
const ART_SIZE = 46;

/** Props of {@link DishTile}. */
export interface DishTileProps {
    dish: Dish;
    /** The meal the dish is usually planned for, which picks its picture. */
    meal: DishGroupKey;
    /** Whether several dishes are being chosen. */
    selecting: boolean;
    checked: boolean;
    onPress: () => void;
    onLongPress: () => void;
}

/**
 * One dish of the cookbook grid (#243): the meal's picture (a snack, or a dish
 * never planned, shows its first letter), the portions the recipe makes, its
 * name, calories and protein, and the macros' share of the calories.
 * @param props - Component props, see {@link DishTileProps}
 * @returns The tile
 */
const DishTile = ({ dish, meal, selecting, checked, onPress, onLongPress }: DishTileProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const hasMealArt = meal === 'breakfast' || meal === 'lunch' || meal === 'dinner';

    return (
        <SelectableRow
            tile
            testID={`dish-row-${dish.id}`}
            checkTestID={`dish-check-${dish.id}`}
            selecting={selecting}
            checked={checked}
            onPress={onPress}
            onLongPress={onLongPress}
            label={dish.name}
        >
            <View style={styles.top}>
                {hasDishImage(dish.image) ? (
                    <View style={styles.art}><DishImage image={dish.image} size={ART_SIZE} fallback={null} testID={`dish-image-${dish.id}`} /></View>
                ) : hasMealArt ? (
                    <View style={styles.art}><MealArt kind={meal} size={ART_SIZE} /></View>
                ) : (
                    <View style={[styles.art, styles.letterArt]}>
                        <Text style={styles.letter}>{dish.name.trim().charAt(0).toUpperCase()}</Text>
                    </View>
                )}
                {dish.servings > 1 && !selecting ? (
                    <View style={styles.servings}>
                        <Text style={styles.servingsText}>{t('servings', { count: dish.servings })}</Text>
                    </View>
                ) : null}
            </View>
            <Text style={styles.name} numberOfLines={2}>{dish.name}</Text>
            <View style={styles.stats}>
                <Text style={styles.calories}>
                    {Math.round(dish.totalCalories).toLocaleString(language)}
                    <Text style={styles.unit}> {t('common:kcal')}</Text>
                </Text>
                <Text style={styles.protein}>{t('protein', { grams: Math.round(dish.totalProtein) })}</Text>
            </View>
            <MacroShareBar values={{ protein: dish.totalProtein, carbs: dish.totalCarbs, fat: dish.totalFat }} />
        </SelectableRow>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    top: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
    },
    art: {
        width: ART_CIRCLE,
        height: ART_CIRCLE,
        borderRadius: ART_CIRCLE / 2,
        backgroundColor: colors.surfaceLight,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.line,
        alignItems: 'center',
        justifyContent: 'center',
    },
    letterArt: {
        backgroundColor: colors.primarySoft,
        borderColor: 'transparent',
    },
    letter: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 28,
        color: colors.primaryText,
    },
    servings: {
        borderRadius: 14,
        backgroundColor: colors.surfaceLight,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    servingsText: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 13,
        color: colors.textSecondary,
    },
    name: {
        fontFamily: FONT_FAMILY.display600,
        fontSize: 17,
        lineHeight: 21,
        color: colors.text,
        marginTop: 14,
        // Two lines' room, so the numbers of tiles side by side line up.
        minHeight: 42,
    },
    stats: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        gap: 6,
        marginTop: 8,
        marginBottom: 10,
    },
    calories: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 20,
        color: colors.text,
    },
    unit: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 13,
        color: colors.textSecondary,
    },
    protein: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 13,
        color: colors.proteinText,
    },
});

export default DishTile;
