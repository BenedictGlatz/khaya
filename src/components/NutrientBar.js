import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import colors from '../theme/colors';

/**
 * Horizontal stacked bar showing protein, carbs, and fat proportions.
 * @param {object} props - Component props
 * @param {number} props.protein - Protein value in grams
 * @param {number} props.carbs - Carbs value in grams
 * @param {number} props.fat - Fat value in grams
 * @param {boolean} [props.showLabels] - Whether to show nutrient labels
 * @param {number} [props.height] - Bar height in pixels
 * @returns {React.ReactElement} Rendered nutrient bar
 */
const NutrientBar = ({ protein, carbs, fat, showLabels = true, height = 8 }) => {
    const { t } = useTranslation();
    const total = protein + carbs + fat;
    if (total === 0) return null;

    const proteinPercent = (protein / total) * 100;
    const carbsPercent = (carbs / total) * 100;
    const fatPercent = (fat / total) * 100;

    return (
        <View style={styles.container}>
            <View style={[styles.barContainer, { height }]}>
                <View style={[styles.proteinBar, { width: `${proteinPercent}%` }]} />
                <View style={[styles.carbsBar, { width: `${carbsPercent}%` }]} />
                <View style={[styles.fatBar, { width: `${fatPercent}%` }]} />
            </View>
            {showLabels && (
                <View style={styles.labelsContainer}>
                    <View style={styles.labelItem}>
                        <View style={[styles.dot, { backgroundColor: colors.protein }]} />
                        <Text style={styles.labelText}>{t('components.nutrientBar.protein', { value: protein })}</Text>
                    </View>
                    <View style={styles.labelItem}>
                        <View style={[styles.dot, { backgroundColor: colors.carbs }]} />
                        <Text style={styles.labelText}>{t('components.nutrientBar.carbs', { value: carbs })}</Text>
                    </View>
                    <View style={styles.labelItem}>
                        <View style={[styles.dot, { backgroundColor: colors.fat }]} />
                        <Text style={styles.labelText}>{t('components.nutrientBar.fat', { value: fat })}</Text>
                    </View>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        width: '100%',
    },
    barContainer: {
        flexDirection: 'row',
        borderRadius: 4,
        overflow: 'hidden',
        backgroundColor: colors.surfaceLight,
    },
    proteinBar: {
        backgroundColor: colors.protein,
        height: '100%',
    },
    carbsBar: {
        backgroundColor: colors.carbs,
        height: '100%',
    },
    fatBar: {
        backgroundColor: colors.fat,
        height: '100%',
    },
    labelsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 6,
    },
    labelItem: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginRight: 4,
    },
    labelText: {
        fontSize: 12,
        color: colors.textSecondary,
    },
});

export default NutrientBar;
