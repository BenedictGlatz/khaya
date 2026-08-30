import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { FOOD_DATABASE } from '@data/foodDatabase';
import { useTranslation } from 'react-i18next';
import NutrientBar from '@features/diet/NutrientBar';
import colors from '@theme/colors';

/**
 * Card displaying a meal slot with food item details and nutrient breakdown.
 * @param {object} props - Component props
 * @param {string} props.mealType - Type of meal (e.g. 'breakfast', 'lunch')
 * @param {string|null} props.foodId - Food database ID or null for empty slot
 * @param {Function} props.onPress - Press handler for meal selection
 * @returns {React.ReactElement} Rendered meal card
 */
const MealCard = ({ mealType, foodId, onPress }) => {
    const { t } = useTranslation();
    const food = foodId ? FOOD_DATABASE[foodId] : null;

    if (!food) {
        return (
            <TouchableOpacity style={[styles.container, styles.emptyContainer]} onPress={onPress}>
                <Text style={styles.emptyText}>{t('components.mealCard.addMeal', { mealType })}</Text>
            </TouchableOpacity>
        );
    }

    return (
        <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
            <View style={styles.header}>
                <Text style={styles.mealType}>{mealType}</Text>
                <Text style={styles.calories}>{food.calories} kcal</Text>
            </View>
            <Text style={styles.foodName}>{food.name}</Text>
            <NutrientBar
                protein={food.protein}
                carbs={food.carbs}
                fat={food.fat}
                showLabels={false}
                height={4}
            />
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: colors.surface,
        borderRadius: 12,
        padding: 12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: colors.surfaceLight,
    },
    emptyContainer: {
        borderStyle: 'dashed',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 20,
    },
    emptyText: {
        color: colors.textMuted,
        fontSize: 14,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    mealType: {
        fontSize: 12,
        color: colors.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    calories: {
        fontSize: 12,
        color: colors.primary,
        fontWeight: '600',
    },
    foodName: {
        fontSize: 14,
        color: colors.text,
        fontWeight: '500',
        marginBottom: 8,
    },
});

export default MealCard;
